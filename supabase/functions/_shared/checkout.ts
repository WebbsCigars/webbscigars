// @ts-expect-error Deno resolves Stripe types at edge-function runtime.
import type Stripe from 'npm:stripe@17.7.0';
import { createServiceClient, getProjectUrl, getServiceRoleKey } from './supabase.ts';
import { getStripeAccountId, getStripeClient } from './stripe.ts';

export interface CartItemPayload {
  product_id: string;
  variant_id?: string | null;
  quantity: number;
  name: string;
  variant_title?: string | null;
  sku?: string | null;
  price: number;
  image?: string | null;
  item_type?: 'product' | 'event' | 'subscription';
  metadata?: Record<string, unknown>;
}

export interface CheckoutPayload {
  customer: {
    name: string;
    email: string;
    phone?: string | null;
  };
  shippingAddress: Record<string, unknown>;
  cartItems: CartItemPayload[];
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  currency?: string;
  legalAcknowledged: boolean;
  discount?: Record<string, unknown> | null;
  rewards?: Record<string, unknown> | null;
  giftCard?: Record<string, unknown> | null;
  memberDiscount?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}

export interface FinalizeResult {
  success: boolean;
  orderId?: string;
  status?: string;
  alreadyFinalized?: boolean;
  pointsInfo?: Record<string, unknown> | null;
  generatedGiftCards?: unknown[];
  subscriptionInfo?: unknown;
  warnings?: string[];
  error?: string;
}

function asCents(value: unknown): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return 0;
  }
  return Math.max(0, Math.round(parsed));
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function buildOrderNotes(checkout: Record<string, unknown>): string | null {
  const notes: string[] = [];
  const memberDiscount = asObject(checkout.member_discount);
  const discount = asObject(checkout.discount);
  const rewards = asObject(checkout.rewards);
  const giftCard = asObject(checkout.gift_card);
  const subtotal = asCents(checkout.subtotal);

  if (memberDiscount && asCents(memberDiscount.amount) > 0) {
    notes.push(
      `72 Club ${asString(memberDiscount.tier)} Member Discount: ${asCents(memberDiscount.percent)}% off products = -$${(asCents(memberDiscount.amount) / 100).toFixed(2)} (on $${(subtotal / 100).toFixed(2)} product subtotal)`,
    );
  }

  if (discount && asCents(discount.discountAmount) > 0) {
    const type = asString(discount.type);
    const value = type === 'percentage'
      ? `${asCents(discount.value)}%`
      : `$${(asCents(discount.discountAmount) / 100).toFixed(2)}`;
    notes.push(`Promo: ${asString(discount.code)} (${value} off) = -$${(asCents(discount.discountAmount) / 100).toFixed(2)}`);
  }

  if (rewards && asCents(rewards.pointsToRedeem) > 0) {
    notes.push(
      `Loyalty Points Redeemed: ${asCents(rewards.pointsToRedeem)} pts @ 100pts/$1 = -$${(asCents(rewards.discountCents) / 100).toFixed(2)} | Remaining balance: ${asCents(rewards.remainingBalance)} pts | Tier: ${asString(rewards.tier, 'Bronze')}`,
    );
  }

  if (giftCard && asCents(giftCard.amountToUse) > 0) {
    notes.push(`Gift Card: ${asString(giftCard.code)} = -$${(asCents(giftCard.amountToUse) / 100).toFixed(2)}`);
  }

  return notes.length > 0 ? notes.join(' | ') : null;
}

function sanitizeCartItems(cartItems: unknown): CartItemPayload[] {
  return asArray(cartItems)
    .map((item) => asObject(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => ({
      product_id: asString(item.product_id),
      variant_id: asString(item.variant_id, '') || null,
      quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
      name: asString(item.name),
      variant_title: asString(item.variant_title, '') || null,
      sku: asString(item.sku, '') || null,
      price: asCents(item.price),
      image: asString(item.image, '') || null,
      item_type: (asString(item.item_type, 'product') as CartItemPayload['item_type']) || 'product',
      metadata: asObject(item.metadata) ?? {},
    }))
    .filter((item) => item.product_id && item.name && item.price >= 0 && item.quantity > 0);
}

function cartSubtotal(cartItems: CartItemPayload[]): number {
  return cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function giftCardProductDetails(metadata: Record<string, unknown> | null, productId: string) {
  const giftCardDetails = asObject(metadata?.giftCardDetails);
  return giftCardDetails ? asObject(giftCardDetails[productId]) : null;
}

async function invokeProjectFunction(name: string, body: Record<string, unknown>) {
  const response = await fetch(`${getProjectUrl()}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getServiceRoleKey()}`,
      apikey: getServiceRoleKey(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new Error(
      typeof data === 'string'
        ? data
        : asString(asObject(data)?.error, `${name} failed with ${response.status}`),
    );
  }

  return data;
}

async function safeInvokeProjectFunction(
  name: string,
  body: Record<string, unknown>,
  warnings: string[],
): Promise<unknown> {
  try {
    return await invokeProjectFunction(name, body);
  } catch (error) {
    warnings.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

async function withStripePaymentIntent(
  paymentIntentId: string,
): Promise<Stripe.Response<Stripe.PaymentIntent>> {
  const stripe = getStripeClient();
  const stripeAccount = getStripeAccountId();
  if (stripeAccount) {
    return await stripe.paymentIntents.retrieve(paymentIntentId, {}, { stripeAccount });
  }
  return await stripe.paymentIntents.retrieve(paymentIntentId);
}

async function markCheckoutStatus(
  checkoutId: string,
  status: string,
  extra: Record<string, unknown> = {},
) {
  const supabase = createServiceClient();
  await supabase
    .from('ecom_pending_checkouts')
    .update({ status, ...extra })
    .eq('id', checkoutId);
}

export function normalizeCheckoutPayload(payload: unknown) {
  const body = asObject(payload);
  if (!body) {
    throw new Error('Invalid request body');
  }

  const customer = asObject(body.customer);
  const shippingAddress = asObject(body.shippingAddress);
  const cartItems = sanitizeCartItems(body.cartItems);

  if (!customer) {
    throw new Error('Customer details are required');
  }

  if (!shippingAddress) {
    throw new Error('Shipping address is required');
  }

  if (!cartItems.length) {
    throw new Error('Cart is empty');
  }

  if (!body.legalAcknowledged) {
    throw new Error('Customer acknowledgment is required');
  }

  const email = asString(customer.email).trim().toLowerCase();
  if (!email) {
    throw new Error('Customer email is required');
  }

  const subtotal = cartSubtotal(cartItems);
  const subtotalCents = asCents(body.subtotalCents) || subtotal;
  const shippingCents = asCents(body.shippingCents);
  const taxCents = asCents(body.taxCents);
  const discountAmount = asCents(asObject(body.discount)?.discountAmount);
  const rewardsAmount = asCents(asObject(body.rewards)?.discountCents);
  const giftCardAmount = asCents(asObject(body.giftCard)?.amountToUse);
  const memberDiscountAmount = asCents(asObject(body.memberDiscount)?.amount);
  const computedTotal = Math.max(0, subtotalCents - discountAmount - rewardsAmount - giftCardAmount - memberDiscountAmount + shippingCents + taxCents);
  const totalCents = asCents(body.totalCents) || computedTotal;

  if (subtotal !== subtotalCents) {
    throw new Error('Checkout subtotal does not match cart items');
  }

  if (computedTotal !== totalCents) {
    throw new Error('Checkout total does not match calculated total');
  }

  return {
    customer: {
      name: asString(customer.name),
      email,
      phone: asString(customer.phone, '') || null,
    },
    shippingAddress,
    cartItems,
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents,
    currency: asString(body.currency, 'usd').toLowerCase(),
    legalAcknowledged: true,
    discount: asObject(body.discount),
    rewards: asObject(body.rewards),
    giftCard: asObject(body.giftCard),
    memberDiscount: asObject(body.memberDiscount),
    metadata: asObject(body.metadata),
  } satisfies CheckoutPayload;
}

export async function finalizeCheckout({
  checkoutId,
  paymentIntentId,
}: {
  checkoutId?: string | null;
  paymentIntentId?: string | null;
}): Promise<FinalizeResult> {
  const supabase = createServiceClient();
  const warnings: string[] = [];

  let checkoutQuery = supabase.from('ecom_pending_checkouts').select('*');
  if (checkoutId) {
    checkoutQuery = checkoutQuery.eq('id', checkoutId);
  } else if (paymentIntentId) {
    checkoutQuery = checkoutQuery.eq('stripe_payment_intent_id', paymentIntentId);
  } else {
    return { success: false, error: 'checkoutId or paymentIntentId is required' };
  }

  const { data: pendingCheckout, error: checkoutError } = await checkoutQuery.single();
  if (checkoutError || !pendingCheckout) {
    return { success: false, error: 'Pending checkout not found' };
  }

  if (pendingCheckout.order_id && pendingCheckout.status === 'completed') {
    const storedResult = asObject(pendingCheckout.result) ?? {};
    return {
      success: true,
      orderId: asString(pendingCheckout.order_id),
      alreadyFinalized: true,
      pointsInfo: asObject(storedResult.pointsInfo),
      generatedGiftCards: asArray(storedResult.generatedGiftCards),
      subscriptionInfo: storedResult.subscriptionInfo ?? null,
      warnings: asArray(storedResult.warnings).map((entry) => String(entry)),
    };
  }

  const { data: lockedRow } = await supabase
    .from('ecom_pending_checkouts')
    .update({ status: 'processing', last_error: null })
    .eq('id', pendingCheckout.id)
    .is('order_id', null)
    .select('*')
    .maybeSingle();

  if (!lockedRow) {
    const { data: freshRow } = await supabase
      .from('ecom_pending_checkouts')
      .select('*')
      .eq('id', pendingCheckout.id)
      .single();

    if (freshRow?.order_id) {
      const storedResult = asObject(freshRow.result) ?? {};
      return {
        success: true,
        orderId: asString(freshRow.order_id),
        alreadyFinalized: true,
        pointsInfo: asObject(storedResult.pointsInfo),
        generatedGiftCards: asArray(storedResult.generatedGiftCards),
        subscriptionInfo: storedResult.subscriptionInfo ?? null,
        warnings: asArray(storedResult.warnings).map((entry) => String(entry)),
      };
    }

    return { success: false, status: 'processing', error: 'Checkout is already being finalized' };
  }

  let paymentIntent: Stripe.Response<Stripe.PaymentIntent> | null = null;
  const effectivePaymentIntentId = asString(lockedRow.stripe_payment_intent_id) || paymentIntentId || null;

  if (effectivePaymentIntentId) {
    try {
      paymentIntent = await withStripePaymentIntent(effectivePaymentIntentId);
    } catch (error) {
      await markCheckoutStatus(lockedRow.id, 'failed', {
        last_error: error instanceof Error ? error.message : String(error),
      });
      return { success: false, error: 'Unable to verify payment with Stripe' };
    }

    if (paymentIntent.status !== 'succeeded') {
      const status = paymentIntent.status === 'processing' ? 'processing' : 'failed';
      await markCheckoutStatus(lockedRow.id, status, {
        last_error: paymentIntent.last_payment_error?.message ?? null,
      });
      return {
        success: false,
        status: paymentIntent.status,
        error: paymentIntent.last_payment_error?.message ?? `Payment status is ${paymentIntent.status}`,
      };
    }
  }

  const customerEmail = asString(lockedRow.email).trim().toLowerCase();
  const customerName = asString(lockedRow.customer_name);
  const customerPhone = asString(lockedRow.phone, '') || null;

  const { data: customer, error: customerError } = await supabase
    .from('ecom_customers')
    .upsert(
      {
        email: customerEmail,
        name: customerName,
        phone: customerPhone,
      },
      { onConflict: 'email' },
    )
    .select('id')
    .single();

  if (customerError || !customer) {
    await markCheckoutStatus(lockedRow.id, 'failed', {
      last_error: customerError?.message ?? 'Failed to create customer',
    });
    return { success: false, error: 'Failed to create customer record' };
  }

  const notes = buildOrderNotes(lockedRow);
  const orderStatus = 'paid';

  const { data: order, error: orderError } = await supabase
    .from('ecom_orders')
    .insert({
      customer_id: customer.id,
      status: orderStatus,
      subtotal: asCents(lockedRow.subtotal),
      tax: asCents(lockedRow.tax),
      shipping: asCents(lockedRow.shipping),
      total: asCents(lockedRow.total),
      shipping_address: lockedRow.shipping_address,
      stripe_payment_intent_id: effectivePaymentIntentId,
      notes,
    })
    .select('id')
    .single();

  if (orderError || !order) {
    await markCheckoutStatus(lockedRow.id, 'failed', {
      last_error: orderError?.message ?? 'Failed to create order',
    });
    return { success: false, error: 'Failed to create order record' };
  }

  const cartItems = sanitizeCartItems(lockedRow.cart_items);
  const orderItems = cartItems.map((item) => ({
    order_id: order.id,
    product_id: item.product_id,
    variant_id: item.variant_id || null,
    product_name: item.name,
    variant_title: item.variant_title || null,
    sku: item.sku || null,
    quantity: item.quantity,
    unit_price: item.price,
    total: item.price * item.quantity,
  }));

  const { error: orderItemsError } = await supabase.from('ecom_order_items').insert(orderItems);
  if (orderItemsError) {
    await markCheckoutStatus(lockedRow.id, 'failed', {
      order_id: order.id,
      last_error: orderItemsError.message,
    });
    return { success: false, error: 'Failed to create order items' };
  }

  const eventItems = cartItems.filter((item) => item.item_type === 'event');
  for (const eventItem of eventItems) {
    const eventMeta = asObject(eventItem.metadata);
    const eventId = asString(eventMeta?.event_id);
    if (!eventId) {
      continue;
    }

    try {
      const { data: rsvpData, error: rsvpError } = await supabase
        .from('vip_event_rsvps')
        .insert({
          event_id: eventId,
          name: customerName,
          email: customerEmail,
          phone: customerPhone,
          guests: eventItem.quantity,
          status: 'confirmed',
          stripe_payment_intent_id: effectivePaymentIntentId,
          amount_paid: eventItem.price * eventItem.quantity,
          notes: `Purchased via backend checkout finalization. Order #${order.id}`,
        })
        .select('id')
        .single();

      if (rsvpError) {
        warnings.push(`vip_event_rsvps: ${rsvpError.message}`);
        continue;
      }

      const { data: currentEvent } = await supabase
        .from('vip_events')
        .select('rsvp_count')
        .eq('id', eventId)
        .single();

      if (currentEvent) {
        await supabase
          .from('vip_events')
          .update({ rsvp_count: (currentEvent.rsvp_count || 0) + eventItem.quantity })
          .eq('id', eventId);
      }

      if (rsvpData?.id) {
        await safeInvokeProjectFunction('send-rsvp-confirmation', {
          rsvpId: rsvpData.id,
          guestName: customerName,
          guestEmail: customerEmail,
          guests: eventItem.quantity,
          amountPaid: eventItem.price * eventItem.quantity,
          stripePaymentIntentId: effectivePaymentIntentId,
          eventTitle: asString(eventMeta?.event_title, eventItem.name),
          eventDate: eventMeta?.event_date ?? null,
          endDate: eventMeta?.end_date ?? null,
          location: eventMeta?.location ?? null,
          address: eventMeta?.address ?? null,
          eventType: eventMeta?.event_type ?? null,
          isMembersOnly: eventMeta?.is_members_only ?? null,
          eventImageUrl: eventMeta?.image_url ?? null,
        }, warnings);
      }
    } catch (error) {
      warnings.push(`vip_events: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const subscriptionItems = cartItems.filter((item) => item.item_type === 'subscription');
  let subscriptionInfo: unknown = null;
  if (subscriptionItems.length > 0) {
    for (const subscriptionItem of subscriptionItems) {
      const subscriptionMeta = asObject(subscriptionItem.metadata);
      const tierName = asString(subscriptionMeta?.tier_name);
      if (!tierName) {
        continue;
      }

      const result = await safeInvokeProjectFunction('manage-club-subscription', {
        action: 'create-subscription',
        email: customerEmail,
        name: customerName,
        tier: tierName,
        paymentIntentId: effectivePaymentIntentId,
        orderId: order.id,
        customerId: customer.id,
      }, warnings) as Record<string, unknown> | null;

      if (result && result.success) {
        subscriptionInfo = {
          tier: tierName,
          cigars: subscriptionMeta?.cigars_per_month ?? null,
          nextBilling: asObject(result.subscription)?.next_billing_date ?? null,
          stripeSubscriptionId: asObject(result.subscription)?.stripe_subscription_id ?? null,
        };
      }
    }

    if (subscriptionInfo) {
      const extraNote = subscriptionItems
        .map((item) => {
          const itemMeta = asObject(item.metadata);
          return `SUBSCRIPTION ACTIVE: ${asString(itemMeta?.tier_name)} Tier (${asString(itemMeta?.cigars_per_month)} cigars/mo) — Stripe recurring billing created.`;
        })
        .join(' | ');

      await supabase
        .from('ecom_orders')
        .update({ notes: [notes, extraNote].filter(Boolean).join(' | ') })
        .eq('id', order.id);
    }
  }

  const discount = asObject(lockedRow.discount);
  if (discount && asString(discount.id)) {
    const { data: currentCode } = await supabase
      .from('ecom_discount_codes')
      .select('uses_count')
      .eq('id', asString(discount.id))
      .single();

    if (currentCode) {
      await supabase
        .from('ecom_discount_codes')
        .update({
          uses_count: (currentCode.uses_count || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('id', asString(discount.id));
    }
  }

  const giftCard = asObject(lockedRow.gift_card);
  if (giftCard && asCents(giftCard.amountToUse) > 0 && asString(giftCard.code)) {
    await safeInvokeProjectFunction('manage-gift-cards', {
      action: 'redeem',
      code: asString(giftCard.code),
      amount: asCents(giftCard.amountToUse),
      orderId: order.id,
    }, warnings);
  }

  const rewards = asObject(lockedRow.rewards);
  if (rewards && asCents(rewards.pointsToRedeem) > 0) {
    await safeInvokeProjectFunction('award-loyalty-points', {
      action: 'redeem',
      email: customerEmail,
      pointsToRedeem: asCents(rewards.pointsToRedeem),
    }, warnings);
  }

  const loyaltyAward = await safeInvokeProjectFunction('award-loyalty-points', {
    action: 'award-purchase',
    email: customerEmail,
    orderId: order.id,
    orderTotal: asCents(lockedRow.subtotal),
  }, warnings) as Record<string, unknown> | null;

  const pointsInfo = loyaltyAward?.success
    ? {
        pointsEarned: asCents(loyaltyAward.pointsEarned),
        bonusPoints: asCents(loyaltyAward.bonusPoints),
        totalAwarded: asCents(loyaltyAward.totalAwarded),
        message: asString(loyaltyAward.message),
        pointsRedeemed: rewards ? asCents(rewards.pointsToRedeem) : 0,
        redeemDiscount: rewards ? asCents(rewards.discountCents) : 0,
      }
    : null;

  const generatedGiftCards: unknown[] = [];
  const metadata = asObject(lockedRow.metadata);
  for (const item of cartItems) {
    if (!item.sku?.startsWith('GC-')) {
      continue;
    }

    const giftCardDetails = giftCardProductDetails(metadata, item.product_id);
    if (!giftCardDetails) {
      continue;
    }

    for (let index = 0; index < item.quantity; index += 1) {
      const generated = await safeInvokeProjectFunction('manage-gift-cards', {
        action: 'generate',
        amount: item.price,
        purchaserEmail: asString(giftCardDetails.senderEmail, customerEmail),
        purchaserName: asString(giftCardDetails.senderName, customerName),
        recipientEmail: asString(
          giftCardDetails.deliveryMethod, 'email') === 'email'
            ? asString(giftCardDetails.recipientEmail)
            : asString(giftCardDetails.senderEmail, customerEmail),
        recipientName: asString(giftCardDetails.recipientName),
        recipientMessage: asString(giftCardDetails.message),
        orderId: order.id,
      }, warnings) as Record<string, unknown> | null;

      if (generated?.success && generated.giftCard) {
        generatedGiftCards.push(generated.giftCard);
        await safeInvokeProjectFunction('send-gift-card-email', {
          recipientEmail: asString(
            asString(giftCardDetails.deliveryMethod, 'email') === 'email'
              ? giftCardDetails.recipientEmail
              : giftCardDetails.senderEmail,
            customerEmail,
          ),
          recipientName: asString(giftCardDetails.recipientName),
          senderName: asString(giftCardDetails.senderName, customerName),
          senderEmail: asString(giftCardDetails.senderEmail, customerEmail),
          code: asString(asObject(generated.giftCard)?.code),
          amount: item.price,
          message: asString(giftCardDetails.message),
        }, warnings);
      }
    }
  }

  await safeInvokeProjectFunction('send-order-confirmation', {
    orderId: order.id,
    customerEmail,
    customerName,
    orderItems,
    subtotal: asCents(lockedRow.subtotal),
    shipping: asCents(lockedRow.shipping),
    tax: asCents(lockedRow.tax),
    total: asCents(lockedRow.total),
    shippingAddress: lockedRow.shipping_address,
  }, warnings);

  const resultPayload = {
    pointsInfo,
    generatedGiftCards,
    subscriptionInfo,
    warnings,
  };

  await supabase
    .from('ecom_pending_checkouts')
    .update({
      status: 'completed',
      order_id: order.id,
      stripe_payment_intent_id: effectivePaymentIntentId,
      completed_at: new Date().toISOString(),
      result: resultPayload,
      last_error: warnings.length ? warnings.join(' | ') : null,
    })
    .eq('id', lockedRow.id);

  return {
    success: true,
    orderId: order.id,
    pointsInfo,
    generatedGiftCards,
    subscriptionInfo,
    warnings,
  };
}

export async function updateCheckoutStatusFromWebhook(
  paymentIntentId: string,
  status: string,
  lastError: string | null,
) {
  const supabase = createServiceClient();
  await supabase
    .from('ecom_pending_checkouts')
    .update({ status, last_error: lastError })
    .eq('stripe_payment_intent_id', paymentIntentId);
}
