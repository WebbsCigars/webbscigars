// Wholesale Invoice & Statement PDF generation utilities
// Uses browser print-to-PDF approach via a new window

interface InvoiceOrder {
  id: string;
  order_number?: string;
  po_number?: string;
  subtotal: number;
  discount: number;
  tax?: number;
  shipping?: number;
  total: number;
  status: string;
  payment_terms?: string;
  payment_status?: string;
  payment_due_date?: string | null;
  notes?: string;
  created_at: string;
}

interface InvoiceItem {
  id: string;
  product_name: string;
  variant_title?: string;
  sku?: string;
  quantity: number;
  wholesale_price: number;
  retail_price?: number;
  total: number;
}

interface AccountInfo {
  business_name: string;
  contact_name: string;
  email: string;
  phone?: string;
  address?: any;
  pricing_tier: string;
  discount_percent: number;
  payment_terms_days: number;
}

interface CreditTransaction {
  id: string;
  type: string;
  amount: number;
  balance_after: number;
  description: string;
  due_date: string | null;
  paid_at: string | null;
  is_overdue: boolean;
  reference: string | null;
  order_id: string | null;
  created_at: string;
}

const formatCents = (cents: number) => '$' + (Math.abs(cents) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', {
  year: 'numeric', month: 'long', day: 'numeric'
});

const formatDateShort = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US', {
  year: 'numeric', month: 'short', day: 'numeric'
});

const baseStyles = `
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: Georgia, 'Times New Roman', serif;
      color: #1a1a1a;
      background: white;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page {
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
    }
    @media print {
      body { padding: 0; }
      .page { max-width: 100%; padding: 20px 30px; }
      .no-print { display: none !important; }
      table { page-break-inside: auto; }
      tr { page-break-inside: avoid; }
      thead { display: table-header-group; }
    }
    @media screen {
      body { background: #f0f0f0; padding: 20px; }
      .page { background: white; box-shadow: 0 2px 20px rgba(0,0,0,0.1); border-radius: 4px; }
    }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 10px 12px; text-align: left; font-size: 12px; }
    th { 
      background: #f8f6f3; 
      font-weight: 700; 
      text-transform: uppercase; 
      letter-spacing: 0.08em; 
      font-size: 10px; 
      color: #666;
      border-bottom: 2px solid #d4c5a9;
    }
    td { border-bottom: 1px solid #eee; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .font-bold { font-weight: 700; }
    .text-gold { color: #8B6914; }
    .text-muted { color: #888; }
    .text-green { color: #16a34a; }
    .text-red { color: #dc2626; }
    .text-sm { font-size: 11px; }
    .text-xs { font-size: 10px; }
    .text-lg { font-size: 16px; }
    .text-xl { font-size: 20px; }
    .text-2xl { font-size: 24px; }
    .mt-1 { margin-top: 4px; }
    .mt-2 { margin-top: 8px; }
    .mt-4 { margin-top: 16px; }
    .mt-6 { margin-top: 24px; }
    .mb-1 { margin-bottom: 4px; }
    .mb-2 { margin-bottom: 8px; }
    .mb-4 { margin-bottom: 16px; }
    .mb-6 { margin-bottom: 24px; }
    .py-1 { padding-top: 4px; padding-bottom: 4px; }
    .line-through { text-decoration: line-through; }
    .uppercase { text-transform: uppercase; }
    .tracking-wide { letter-spacing: 0.1em; }
    .border-t { border-top: 1px solid #ddd; }
    .border-b { border-bottom: 1px solid #ddd; }
    .border-t-2 { border-top: 2px solid #1a1a1a; }
    .border-b-2 { border-bottom: 2px solid #1a1a1a; }
    .border-gold { border-color: #d4c5a9; }
    .bg-cream { background: #f8f6f3; }
    .bg-gold-light { background: #faf7f0; }
    .mono { font-family: 'Courier New', monospace; }
    .print-btn {
      display: block;
      margin: 20px auto;
      padding: 12px 32px;
      background: #1a1a1a;
      color: white;
      border: none;
      border-radius: 6px;
      font-family: Georgia, serif;
      font-size: 14px;
      cursor: pointer;
      letter-spacing: 0.05em;
    }
    .print-btn:hover { background: #333; }
    .watermark {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-45deg);
      font-size: 80px;
      color: rgba(201, 169, 97, 0.06);
      font-weight: 700;
      letter-spacing: 0.1em;
      pointer-events: none;
      z-index: 0;
    }
  </style>
`;

function getHeaderHtml(title: string) {
  return `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 20px; border-bottom: 3px solid #1a1a1a; margin-bottom: 24px;">
      <div>
        <h1 style="font-size: 28px; font-weight: 700; letter-spacing: 0.02em; color: #1a1a1a;">Webb's Cigars</h1>
        <p style="font-size: 10px; letter-spacing: 0.3em; text-transform: uppercase; color: #8B6914; margin-top: 4px;">WHOLESALE DIVISION</p>
      </div>
      <div style="text-align: right;">
        <h2 style="font-size: 22px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #1a1a1a;">${title}</h2>
      </div>
    </div>
  `;
}

function getFooterHtml(confidentialTo: string) {
  return `
    <div style="margin-top: 40px; padding-top: 16px; border-top: 2px solid #1a1a1a;">
      <div style="display: flex; justify-content: space-between; align-items: flex-end;">
        <div>
          <p style="font-size: 11px; color: #666;">Webb's Cigars — Wholesale Division</p>
          <p style="font-size: 10px; color: #999; margin-top: 2px;">Thank you for your business. Payment inquiries: wholesale@webbscigars.com</p>
        </div>
        <div style="text-align: right;">
          <p style="font-size: 10px; color: #999;">Confidential — For ${confidentialTo} use only</p>
          <p style="font-size: 10px; color: #999; margin-top: 2px;">Generated ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
        </div>
      </div>
    </div>
  `;
}

function getPaymentTermsBox(order: InvoiceOrder, account: AccountInfo) {
  const terms = order.payment_terms || `Net ${account.payment_terms_days}`;
  const dueDate = order.payment_due_date
    ? formatDate(order.payment_due_date)
    : '—';
  const isOverdue = order.payment_status === 'overdue';

  return `
    <div style="background: ${isOverdue ? '#fef2f2' : '#faf7f0'}; border: 1px solid ${isOverdue ? '#fecaca' : '#d4c5a9'}; border-radius: 6px; padding: 16px; margin-top: 20px;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Payment Terms</p>
          <p style="font-size: 16px; font-weight: 700; color: #1a1a1a;">${terms}</p>
        </div>
        <div style="text-align: center;">
          <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Payment Due</p>
          <p style="font-size: 16px; font-weight: 700; color: ${isOverdue ? '#dc2626' : '#1a1a1a'};">${dueDate}</p>
        </div>
        <div style="text-align: right;">
          <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Status</p>
          <p style="font-size: 16px; font-weight: 700; color: ${isOverdue ? '#dc2626' : order.payment_status === 'paid' ? '#16a34a' : '#8B6914'}; text-transform: capitalize;">
            ${isOverdue ? 'OVERDUE' : (order.payment_status || 'Invoiced')}
          </p>
        </div>
      </div>
    </div>
  `;
}

export function generateInvoiceHtml(
  order: InvoiceOrder,
  items: InvoiceItem[],
  account: AccountInfo
): string {
  const invoiceNumber = order.order_number || order.id.slice(0, 8).toUpperCase();
  const orderDate = formatDate(order.created_at);
  const terms = order.payment_terms || `Net ${account.payment_terms_days}`;

  const addressParts = [];
  if (account.address) {
    if (account.address.line1 || account.address.street) addressParts.push(account.address.line1 || account.address.street);
    if (account.address.line2) addressParts.push(account.address.line2);
    const cityStateZip = [account.address.city, account.address.state, account.address.zip || account.address.postal_code].filter(Boolean).join(', ');
    if (cityStateZip) addressParts.push(cityStateZip);
    if (account.address.country) addressParts.push(account.address.country);
  }

  const itemsHtml = items.map((item, i) => `
    <tr style="background: ${i % 2 === 0 ? 'white' : '#fafaf8'};">
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px;">
        <strong>${item.product_name}</strong>
        ${item.variant_title ? `<br><span style="color: #888; font-size: 11px;">${item.variant_title}</span>` : ''}
      </td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 11px; font-family: 'Courier New', monospace; color: #666;">${item.sku || '—'}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: center;">${item.quantity}</td>
      ${item.retail_price ? `<td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; color: #999; text-decoration: line-through;">${formatCents(item.retail_price)}</td>` : ''}
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; font-weight: 700;">${formatCents(item.wholesale_price)}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; font-weight: 700;">${formatCents(item.total)}</td>
    </tr>
  `).join('');

  const hasRetailPrices = items.some(i => i.retail_price);

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Invoice ${invoiceNumber} — Webb's Cigars</title>
      ${baseStyles}
    </head>
    <body>
      <div class="watermark">WEBB'S</div>
      <button class="print-btn no-print" onclick="window.print()">Print / Save as PDF</button>
      <div class="page">
        ${getHeaderHtml('Invoice')}

        <!-- Invoice Details -->
        <div style="display: flex; justify-content: space-between; margin-bottom: 24px;">
          <div>
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 6px;">Bill To</p>
            <p style="font-size: 14px; font-weight: 700;">${account.business_name}</p>
            <p style="font-size: 12px; color: #555; margin-top: 2px;">${account.contact_name}</p>
            ${account.email ? `<p style="font-size: 11px; color: #888; margin-top: 2px;">${account.email}</p>` : ''}
            ${account.phone ? `<p style="font-size: 11px; color: #888; margin-top: 1px;">${account.phone}</p>` : ''}
            ${addressParts.map(line => `<p style="font-size: 11px; color: #888; margin-top: 1px;">${line}</p>`).join('')}
          </div>
          <div style="text-align: right;">
            <div style="background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 6px; padding: 16px; min-width: 220px;">
              <div style="margin-bottom: 10px;">
                <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Invoice Number</p>
                <p style="font-size: 18px; font-weight: 700; color: #1a1a1a; font-family: 'Courier New', monospace;">INV-${invoiceNumber}</p>
              </div>
              <div style="margin-bottom: 10px;">
                <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Invoice Date</p>
                <p style="font-size: 12px; color: #1a1a1a;">${orderDate}</p>
              </div>
              <div style="margin-bottom: 10px;">
                <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Payment Terms</p>
                <p style="font-size: 12px; font-weight: 700; color: #8B6914;">${terms}</p>
              </div>
              ${order.po_number ? `
              <div>
                <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">PO Number</p>
                <p style="font-size: 12px; color: #1a1a1a;">${order.po_number}</p>
              </div>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- Pricing Tier Badge -->
        <div style="display: inline-block; background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 4px; padding: 6px 14px; margin-bottom: 20px;">
          <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Pricing Tier:</span>
          <span style="font-size: 12px; font-weight: 700; color: #8B6914; text-transform: capitalize; margin-left: 6px;">${account.pricing_tier}</span>
          <span style="font-size: 11px; color: #666; margin-left: 6px;">(${account.discount_percent}% wholesale discount)</span>
        </div>

        <!-- Line Items -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 0;">
          <thead>
            <tr>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: left;">Item</th>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: left;">SKU</th>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: center;">Qty</th>
              ${hasRetailPrices ? `<th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: right;">Retail</th>` : ''}
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: right;">Unit Price</th>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: right;">Line Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <!-- Totals -->
        <div style="display: flex; justify-content: flex-end; margin-top: 0;">
          <div style="width: 280px;">
            <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
              <span style="color: #666;">Subtotal</span>
              <span>${formatCents(order.subtotal)}</span>
            </div>
            ${order.discount > 0 ? `
            <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
              <span style="color: #16a34a;">Wholesale Discount</span>
              <span style="color: #16a34a;">-${formatCents(order.discount)}</span>
            </div>
            ` : ''}
            ${(order.tax || 0) > 0 ? `
            <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
              <span style="color: #666;">Tax</span>
              <span>${formatCents(order.tax || 0)}</span>
            </div>
            ` : ''}
            ${(order.shipping || 0) > 0 ? `
            <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
              <span style="color: #666;">Shipping</span>
              <span>${formatCents(order.shipping || 0)}</span>
            </div>
            ` : ''}
            <div style="display: flex; justify-content: space-between; padding: 12px; font-size: 16px; font-weight: 700; border-top: 2px solid #1a1a1a; margin-top: 4px;">
              <span>Total Due</span>
              <span>${formatCents(order.total)}</span>
            </div>
          </div>
        </div>

        ${getPaymentTermsBox(order, account)}

        ${order.notes ? `
        <div style="margin-top: 20px; background: #f8f6f3; border-radius: 6px; padding: 14px;">
          <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Order Notes</p>
          <p style="font-size: 12px; color: #555;">${order.notes}</p>
        </div>
        ` : ''}

        <!-- Payment Instructions -->
        <div style="margin-top: 24px; padding: 16px; border: 1px solid #eee; border-radius: 6px;">
          <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 8px;">Payment Instructions</p>
          <p style="font-size: 11px; color: #555; line-height: 1.6;">
            Please remit payment within the specified terms. For questions regarding this invoice, 
            contact our wholesale team at <strong>wholesale@webbscigars.com</strong>.
            Reference invoice number <strong>INV-${invoiceNumber}</strong> with all correspondence and payments.
          </p>
        </div>

        ${getFooterHtml(account.business_name)}
      </div>
    </body>
    </html>
  `;
}

export function generateStatementHtml(
  transactions: CreditTransaction[],
  invoices: { id: string; order_number?: string; total: number; payment_status: string; payment_due_date?: string | null; payment_terms?: string; created_at: string }[],
  account: AccountInfo,
  creditLimit: number,
  creditBalance: number
): string {
  const usedCredit = creditLimit - creditBalance;
  const statementDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const totalOutstanding = invoices
    .filter(i => ['invoiced', 'overdue', 'partial'].includes(i.payment_status))
    .reduce((sum, i) => sum + (i.total || 0), 0);

  const overdueAmount = invoices
    .filter(i => i.payment_status === 'overdue')
    .reduce((sum, i) => sum + (i.total || 0), 0);

  const invoiceRowsHtml = invoices.length > 0 ? invoices.map((inv, i) => {
    const isOverdue = inv.payment_status === 'overdue';
    const isPaid = inv.payment_status === 'paid';
    return `
      <tr style="background: ${i % 2 === 0 ? 'white' : '#fafaf8'};">
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 12px; font-weight: 600;">
          INV-${inv.order_number || inv.id.slice(0, 8).toUpperCase()}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; color: #666;">
          ${formatDateShort(inv.created_at)}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; color: #666;">
          ${inv.payment_terms || `Net ${account.payment_terms_days}`}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; color: ${isOverdue ? '#dc2626' : '#666'};">
          ${inv.payment_due_date ? formatDateShort(inv.payment_due_date) : '—'}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; text-align: center;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700;
            background: ${isOverdue ? '#fef2f2' : isPaid ? '#f0fdf4' : '#fefce8'}; 
            color: ${isOverdue ? '#dc2626' : isPaid ? '#16a34a' : '#a16207'}; 
            border: 1px solid ${isOverdue ? '#fecaca' : isPaid ? '#bbf7d0' : '#fde68a'};">
            ${inv.payment_status}
          </span>
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; font-weight: 700;">
          ${formatCents(inv.total)}
        </td>
      </tr>
    `;
  }).join('') : `
    <tr><td colspan="6" style="padding: 20px; text-align: center; color: #999; font-size: 12px;">No invoices on record</td></tr>
  `;

  const txRowsHtml = transactions.length > 0 ? transactions.map((tx, i) => {
    const isDebit = tx.type === 'debit';
    const isPayment = tx.type === 'payment';
    const isCredit = tx.type === 'credit';
    return `
      <tr style="background: ${i % 2 === 0 ? 'white' : '#fafaf8'};">
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; color: #666;">
          ${formatDateShort(tx.created_at)}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; text-transform: capitalize; font-weight: 600;
          color: ${isDebit ? '#dc2626' : isPayment ? '#16a34a' : isCredit ? '#8B6914' : '#2563eb'};">
          ${tx.type}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; color: #555;">
          ${tx.description || '—'}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; color: #888; font-family: 'Courier New', monospace;">
          ${tx.reference || '—'}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; font-weight: 700;
          color: ${isDebit ? '#dc2626' : '#16a34a'};">
          ${isDebit ? '-' : '+'}${formatCents(tx.amount)}
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; color: #555;">
          ${formatCents(tx.balance_after)}
        </td>
      </tr>
    `;
  }).join('') : `
    <tr><td colspan="6" style="padding: 20px; text-align: center; color: #999; font-size: 12px;">No transactions on record</td></tr>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Account Statement — ${account.business_name} — Webb's Cigars</title>
      ${baseStyles}
    </head>
    <body>
      <div class="watermark">WEBB'S</div>
      <button class="print-btn no-print" onclick="window.print()">Print / Save as PDF</button>
      <div class="page">
        ${getHeaderHtml('Account Statement')}

        <!-- Account Details -->
        <div style="display: flex; justify-content: space-between; margin-bottom: 24px;">
          <div>
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 6px;">Account Holder</p>
            <p style="font-size: 14px; font-weight: 700;">${account.business_name}</p>
            <p style="font-size: 12px; color: #555; margin-top: 2px;">${account.contact_name}</p>
            ${account.email ? `<p style="font-size: 11px; color: #888; margin-top: 2px;">${account.email}</p>` : ''}
            ${account.phone ? `<p style="font-size: 11px; color: #888; margin-top: 1px;">${account.phone}</p>` : ''}
          </div>
          <div style="text-align: right;">
            <div style="background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 6px; padding: 16px; min-width: 220px;">
              <div style="margin-bottom: 10px;">
                <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Statement Date</p>
                <p style="font-size: 14px; font-weight: 700; color: #1a1a1a;">${statementDate}</p>
              </div>
              <div style="margin-bottom: 10px;">
                <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Pricing Tier</p>
                <p style="font-size: 12px; font-weight: 700; color: #8B6914; text-transform: capitalize;">${account.pricing_tier} (${account.discount_percent}% off)</p>
              </div>
              <div>
                <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Payment Terms</p>
                <p style="font-size: 12px; font-weight: 700; color: #8B6914;">Net ${account.payment_terms_days}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Credit Summary -->
        <div style="display: flex; gap: 16px; margin-bottom: 28px;">
          <div style="flex: 1; background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 6px; padding: 16px; text-align: center;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Credit Limit</p>
            <p style="font-size: 20px; font-weight: 700; color: #1a1a1a;">${formatCents(creditLimit)}</p>
          </div>
          <div style="flex: 1; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 16px; text-align: center;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Available Credit</p>
            <p style="font-size: 20px; font-weight: 700; color: #16a34a;">${formatCents(creditBalance)}</p>
          </div>
          <div style="flex: 1; background: #fefce8; border: 1px solid #fde68a; border-radius: 6px; padding: 16px; text-align: center;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Outstanding</p>
            <p style="font-size: 20px; font-weight: 700; color: #a16207;">${formatCents(totalOutstanding)}</p>
          </div>
          ${overdueAmount > 0 ? `
          <div style="flex: 1; background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 16px; text-align: center;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Overdue</p>
            <p style="font-size: 20px; font-weight: 700; color: #dc2626;">${formatCents(overdueAmount)}</p>
          </div>
          ` : `
          <div style="flex: 1; background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 6px; padding: 16px; text-align: center;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Used Credit</p>
            <p style="font-size: 20px; font-weight: 700; color: #1a1a1a;">${formatCents(usedCredit)}</p>
          </div>
          `}
        </div>

        <!-- Invoices Section -->
        <div style="margin-bottom: 32px;">
          <h3 style="font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #1a1a1a; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #ddd;">
            Invoice Summary
          </h3>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Invoice</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Date</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Terms</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Due Date</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: center;">Status</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${invoiceRowsHtml}
            </tbody>
            ${invoices.length > 0 ? `
            <tfoot>
              <tr>
                <td colspan="5" style="padding: 10px 12px; font-size: 12px; font-weight: 700; text-align: right; border-top: 2px solid #1a1a1a;">Total Outstanding</td>
                <td style="padding: 10px 12px; font-size: 14px; font-weight: 700; text-align: right; border-top: 2px solid #1a1a1a;">${formatCents(totalOutstanding)}</td>
              </tr>
            </tfoot>
            ` : ''}
          </table>
        </div>

        <!-- Transaction History -->
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #1a1a1a; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #ddd;">
            Transaction History
          </h3>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Date</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Type</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Description</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Reference</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: right;">Amount</th>
                <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: right;">Balance</th>
              </tr>
            </thead>
            <tbody>
              ${txRowsHtml}
            </tbody>
          </table>
        </div>

        <!-- Notes -->
        <div style="background: #f8f6f3; border-radius: 6px; padding: 14px; margin-bottom: 8px;">
          <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 6px;">Terms & Conditions</p>
          <p style="font-size: 11px; color: #555; line-height: 1.6;">
            All invoices are due within the specified payment terms. Late payments may result in credit holds or adjustments to credit limits.
            For payment inquiries, please contact <strong>wholesale@webbscigars.com</strong> and reference your account name.
          </p>
        </div>

        ${getFooterHtml(account.business_name)}
      </div>
    </body>
    </html>
  `;
}

// Internal helper: generates just the invoice page content (no html/head/body wrapper)
function generateInvoicePageContent(
  order: InvoiceOrder,
  items: InvoiceItem[],
  account: AccountInfo
): string {
  const invoiceNumber = order.order_number || order.id.slice(0, 8).toUpperCase();
  const orderDate = formatDate(order.created_at);
  const terms = order.payment_terms || `Net ${account.payment_terms_days}`;

  const addressParts: string[] = [];
  if (account.address) {
    if (account.address.line1 || account.address.street) addressParts.push(account.address.line1 || account.address.street);
    if (account.address.line2) addressParts.push(account.address.line2);
    const cityStateZip = [account.address.city, account.address.state, account.address.zip || account.address.postal_code].filter(Boolean).join(', ');
    if (cityStateZip) addressParts.push(cityStateZip);
    if (account.address.country) addressParts.push(account.address.country);
  }

  const itemsHtml = items.map((item, i) => `
    <tr style="background: ${i % 2 === 0 ? 'white' : '#fafaf8'};">
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px;">
        <strong>${item.product_name}</strong>
        ${item.variant_title ? `<br><span style="color: #888; font-size: 11px;">${item.variant_title}</span>` : ''}
      </td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 11px; font-family: 'Courier New', monospace; color: #666;">${item.sku || '—'}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: center;">${item.quantity}</td>
      ${item.retail_price ? `<td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; color: #999; text-decoration: line-through;">${formatCents(item.retail_price)}</td>` : ''}
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; font-weight: 700;">${formatCents(item.wholesale_price)}</td>
      <td style="padding: 10px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; font-weight: 700;">${formatCents(item.total)}</td>
    </tr>
  `).join('');

  const hasRetailPrices = items.some(i => i.retail_price);

  return `
    ${getHeaderHtml('Invoice')}

    <div style="display: flex; justify-content: space-between; margin-bottom: 24px;">
      <div>
        <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 6px;">Bill To</p>
        <p style="font-size: 14px; font-weight: 700;">${account.business_name}</p>
        <p style="font-size: 12px; color: #555; margin-top: 2px;">${account.contact_name}</p>
        ${account.email ? `<p style="font-size: 11px; color: #888; margin-top: 2px;">${account.email}</p>` : ''}
        ${account.phone ? `<p style="font-size: 11px; color: #888; margin-top: 1px;">${account.phone}</p>` : ''}
        ${addressParts.map(line => `<p style="font-size: 11px; color: #888; margin-top: 1px;">${line}</p>`).join('')}
      </div>
      <div style="text-align: right;">
        <div style="background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 6px; padding: 16px; min-width: 220px;">
          <div style="margin-bottom: 10px;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Invoice Number</p>
            <p style="font-size: 18px; font-weight: 700; color: #1a1a1a; font-family: 'Courier New', monospace;">INV-${invoiceNumber}</p>
          </div>
          <div style="margin-bottom: 10px;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Invoice Date</p>
            <p style="font-size: 12px; color: #1a1a1a;">${orderDate}</p>
          </div>
          <div style="margin-bottom: 10px;">
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Payment Terms</p>
            <p style="font-size: 12px; font-weight: 700; color: #8B6914;">${terms}</p>
          </div>
          ${order.po_number ? `
          <div>
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">PO Number</p>
            <p style="font-size: 12px; color: #1a1a1a;">${order.po_number}</p>
          </div>
          ` : ''}
        </div>
      </div>
    </div>

    <div style="display: inline-block; background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 4px; padding: 6px 14px; margin-bottom: 20px;">
      <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888;">Pricing Tier:</span>
      <span style="font-size: 12px; font-weight: 700; color: #8B6914; text-transform: capitalize; margin-left: 6px;">${account.pricing_tier}</span>
      <span style="font-size: 11px; color: #666; margin-left: 6px;">(${account.discount_percent}% wholesale discount)</span>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 0;">
      <thead>
        <tr>
          <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: left;">Item</th>
          <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: left;">SKU</th>
          <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: center;">Qty</th>
          ${hasRetailPrices ? `<th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: right;">Retail</th>` : ''}
          <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: right;">Unit Price</th>
          <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 10px 12px; text-align: right;">Line Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
      </tbody>
    </table>

    <div style="display: flex; justify-content: flex-end; margin-top: 0;">
      <div style="width: 280px;">
        <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
          <span style="color: #666;">Subtotal</span>
          <span>${formatCents(order.subtotal)}</span>
        </div>
        ${order.discount > 0 ? `
        <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
          <span style="color: #16a34a;">Wholesale Discount</span>
          <span style="color: #16a34a;">-${formatCents(order.discount)}</span>
        </div>
        ` : ''}
        ${(order.tax || 0) > 0 ? `
        <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
          <span style="color: #666;">Tax</span>
          <span>${formatCents(order.tax || 0)}</span>
        </div>
        ` : ''}
        ${(order.shipping || 0) > 0 ? `
        <div style="display: flex; justify-content: space-between; padding: 8px 12px; font-size: 12px;">
          <span style="color: #666;">Shipping</span>
          <span>${formatCents(order.shipping || 0)}</span>
        </div>
        ` : ''}
        <div style="display: flex; justify-content: space-between; padding: 12px; font-size: 16px; font-weight: 700; border-top: 2px solid #1a1a1a; margin-top: 4px;">
          <span>Total Due</span>
          <span>${formatCents(order.total)}</span>
        </div>
      </div>
    </div>

    ${getPaymentTermsBox(order, account)}

    ${order.notes ? `
    <div style="margin-top: 20px; background: #f8f6f3; border-radius: 6px; padding: 14px;">
      <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Order Notes</p>
      <p style="font-size: 12px; color: #555;">${order.notes}</p>
    </div>
    ` : ''}

    <div style="margin-top: 24px; padding: 16px; border: 1px solid #eee; border-radius: 6px;">
      <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 8px;">Payment Instructions</p>
      <p style="font-size: 11px; color: #555; line-height: 1.6;">
        Please remit payment within the specified terms. For questions regarding this invoice, 
        contact our wholesale team at <strong>wholesale@webbscigars.com</strong>.
        Reference invoice number <strong>INV-${invoiceNumber}</strong> with all correspondence and payments.
      </p>
    </div>

    ${getFooterHtml(account.business_name)}
  `;
}

export interface CombinedInvoiceEntry {
  order: InvoiceOrder;
  items: InvoiceItem[];
}

export function generateCombinedInvoicesHtml(
  entries: CombinedInvoiceEntry[],
  account: AccountInfo
): string {
  const invoiceCount = entries.length;
  const totalAmount = entries.reduce((sum, e) => sum + e.order.total, 0);
  const generatedDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  // Build cover page
  const coverPage = `
    <div class="page" style="min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
      <div style="margin-bottom: 48px;">
        <h1 style="font-size: 36px; font-weight: 700; letter-spacing: 0.02em; color: #1a1a1a; margin-bottom: 8px;">Webb's Cigars</h1>
        <p style="font-size: 11px; letter-spacing: 0.35em; text-transform: uppercase; color: #8B6914;">WHOLESALE DIVISION</p>
      </div>
      <div style="width: 60px; height: 2px; background: #d4c5a9; margin: 0 auto 48px;"></div>
      <h2 style="font-size: 28px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: #1a1a1a; margin-bottom: 32px;">Invoice Package</h2>
      <div style="background: #f8f6f3; border: 1px solid #d4c5a9; border-radius: 8px; padding: 28px 48px; display: inline-block; margin-bottom: 40px;">
        <div style="display: flex; gap: 48px; align-items: center;">
          <div>
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Prepared For</p>
            <p style="font-size: 16px; font-weight: 700; color: #1a1a1a;">${account.business_name}</p>
          </div>
          <div style="width: 1px; height: 40px; background: #d4c5a9;"></div>
          <div>
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Invoices Included</p>
            <p style="font-size: 16px; font-weight: 700; color: #8B6914;">${invoiceCount}</p>
          </div>
          <div style="width: 1px; height: 40px; background: #d4c5a9;"></div>
          <div>
            <p style="font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: #888; margin-bottom: 4px;">Combined Total</p>
            <p style="font-size: 16px; font-weight: 700; color: #1a1a1a;">${formatCents(totalAmount)}</p>
          </div>
        </div>
      </div>

      <!-- Invoice index table -->
      <div style="width: 100%; max-width: 600px; margin: 0 auto;">
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Invoice #</th>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: left;">Date</th>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: center;">Status</th>
              <th style="background: #f8f6f3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; color: #666; border-bottom: 2px solid #d4c5a9; padding: 8px 12px; text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${entries.map((entry, i) => {
              const invNum = entry.order.order_number || entry.order.id.slice(0, 8).toUpperCase();
              const isOverdue = entry.order.payment_status === 'overdue';
              const isPaid = entry.order.payment_status === 'paid';
              return `
                <tr style="background: ${i % 2 === 0 ? 'white' : '#fafaf8'};">
                  <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 12px; font-weight: 600; font-family: 'Courier New', monospace;">INV-${invNum}</td>
                  <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; color: #666;">${formatDateShort(entry.order.created_at)}</td>
                  <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 11px; text-align: center;">
                    <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700;
                      background: ${isOverdue ? '#fef2f2' : isPaid ? '#f0fdf4' : '#fefce8'}; 
                      color: ${isOverdue ? '#dc2626' : isPaid ? '#16a34a' : '#a16207'}; 
                      border: 1px solid ${isOverdue ? '#fecaca' : isPaid ? '#bbf7d0' : '#fde68a'};">
                      ${entry.order.payment_status || 'invoiced'}
                    </span>
                  </td>
                  <td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 12px; text-align: right; font-weight: 700;">${formatCents(entry.order.total)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="padding: 10px 12px; font-size: 13px; font-weight: 700; text-align: right; border-top: 2px solid #1a1a1a;">Combined Total</td>
              <td style="padding: 10px 12px; font-size: 14px; font-weight: 700; text-align: right; border-top: 2px solid #1a1a1a;">${formatCents(totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div style="margin-top: 48px;">
        <p style="font-size: 10px; color: #999;">Generated ${generatedDate}</p>
        <p style="font-size: 10px; color: #999; margin-top: 2px;">Confidential — For ${account.business_name} use only</p>
      </div>
    </div>
  `;

  // Build individual invoice pages
  const invoicePages = entries.map((entry, index) => {
    const isLast = index === entries.length - 1;
    return `
      <div class="page" style="${!isLast ? 'page-break-after: always;' : ''}">
        ${generateInvoicePageContent(entry.order, entry.items, account)}
      </div>
    `;
  }).join('');

  // Combined styles with page-break support
  const combinedStyles = `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        font-family: Georgia, 'Times New Roman', serif;
        color: #1a1a1a;
        background: white;
        padding: 0;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .page {
        max-width: 800px;
        margin: 0 auto;
        padding: 40px;
        page-break-after: always;
      }
      .page:last-child {
        page-break-after: auto;
      }
      @media print {
        body { padding: 0; }
        .page { max-width: 100%; padding: 20px 30px; }
        .no-print { display: none !important; }
        table { page-break-inside: auto; }
        tr { page-break-inside: avoid; }
        thead { display: table-header-group; }
      }
      @media screen {
        body { background: #f0f0f0; padding: 20px; }
        .page { background: white; box-shadow: 0 2px 20px rgba(0,0,0,0.1); border-radius: 4px; margin-bottom: 24px; }
      }
      table { width: 100%; border-collapse: collapse; }
      th, td { padding: 10px 12px; text-align: left; font-size: 12px; }
      th { 
        background: #f8f6f3; 
        font-weight: 700; 
        text-transform: uppercase; 
        letter-spacing: 0.08em; 
        font-size: 10px; 
        color: #666;
        border-bottom: 2px solid #d4c5a9;
      }
      td { border-bottom: 1px solid #eee; }
      .print-btn {
        display: block;
        margin: 20px auto;
        padding: 12px 32px;
        background: #1a1a1a;
        color: white;
        border: none;
        border-radius: 6px;
        font-family: Georgia, serif;
        font-size: 14px;
        cursor: pointer;
        letter-spacing: 0.05em;
      }
      .print-btn:hover { background: #333; }
      .toolbar {
        position: sticky;
        top: 0;
        z-index: 100;
        background: #1a1a1a;
        padding: 12px 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
        box-shadow: 0 2px 12px rgba(0,0,0,0.2);
      }
      .toolbar p {
        color: #d4c5a9;
        font-size: 13px;
        letter-spacing: 0.03em;
      }
      .toolbar .count {
        background: #8B6914;
        color: white;
        padding: 2px 10px;
        border-radius: 12px;
        font-size: 12px;
        font-weight: 700;
      }
      .watermark {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-45deg);
        font-size: 80px;
        color: rgba(201, 169, 97, 0.06);
        font-weight: 700;
        letter-spacing: 0.1em;
        pointer-events: none;
        z-index: 0;
      }
    </style>
  `;

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Invoice Package (${invoiceCount} invoices) — Webb's Cigars</title>
      ${combinedStyles}
    </head>
    <body>
      <div class="watermark">WEBB'S</div>
      <div class="toolbar no-print">
        <p>Webb's Cigars — Invoice Package</p>
        <span class="count">${invoiceCount} invoice${invoiceCount !== 1 ? 's' : ''}</span>
        <p style="color: #888;">|</p>
        <p>Total: <strong style="color: #C9A961;">${formatCents(totalAmount)}</strong></p>
        <button class="print-btn" style="margin: 0; padding: 8px 24px; font-size: 13px;" onclick="window.print()">Print / Save as PDF</button>
      </div>
      ${coverPage}
      ${invoicePages}
    </body>
    </html>
  `;
}

export function openPrintWindow(html: string) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    // Fallback: try with a named window
    const fallbackWindow = window.open('', 'invoice_print');
    if (!fallbackWindow) {
      alert('Please allow pop-ups to download invoices.');
      return;
    }
    fallbackWindow.document.write(html);
    fallbackWindow.document.close();
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
}
