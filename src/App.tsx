import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { WishlistProvider } from "@/contexts/WishlistContext";
import { WholesaleAuthProvider } from "@/contexts/WholesaleAuthContext";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import ChatWidget from "@/components/ChatWidget";
import Index from "./pages/Index";


import ProductPage from "./pages/ProductPage";
import CollectionPage from "./pages/CollectionPage";
import ShopPage from "./pages/ShopPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrderConfirmation from "./pages/OrderConfirmation";
import PairingGuide from "./pages/PairingGuide";
import MembershipPage from "./pages/MembershipPage";
import CigarClub from "./pages/CigarClub";
import StoreLocator from "./pages/StoreLocator";
import CraftPage from "./pages/CraftPage";
import PhilanthropyPage from "./pages/PhilanthropyPage";
import ExperiencePage from "./pages/ExperiencePage";
import ContactPage from "./pages/ContactPage";
import ShippingPage from "./pages/ShippingPage";
import WishlistPage from "./pages/WishlistPage";
import OrdersPage from "./pages/OrdersPage";
import RewardsPage from "./pages/RewardsPage";
import GiftCardsPage from "./pages/GiftCardsPage";
import LoginPage from "./pages/LoginPage";
import AccountDashboard from "./pages/AccountDashboard";
import AccountOrders from "./pages/AccountOrders";
import AccountAddresses from "./pages/AccountAddresses";
import AccountLoyalty from "./pages/AccountLoyalty";
import AccountGiftCards from "./pages/AccountGiftCards";
import AccountSubscription from "./pages/AccountSubscription";
import AccountReferralPage from "./pages/AccountReferralPage";

import AdminDashboard from "./pages/AdminDashboard";
import AdminOrdersPage from "./pages/AdminOrdersPage";

import AdminReviewsPage from "./pages/AdminReviewsPage";
import AdminDiscountsPage from "./pages/AdminDiscountsPage";
import AdminInventoryPage from "./pages/AdminInventoryPage";
import AdminGiftCardsPage from "./pages/AdminGiftCardsPage";
import AdminLoyaltyPage from "./pages/AdminLoyaltyPage";
import AdminQuestionsPage from "./pages/AdminQuestionsPage";
import AdminCustomersPage from "./pages/AdminCustomersPage";
import AdminAnalyticsPage from "./pages/AdminAnalyticsPage";
import AdminShipmentsPage from "./pages/AdminShipmentsPage";
import AdminWholesalePage from "./pages/AdminWholesalePage";
import AdminMessagesPage from "./pages/AdminMessagesPage";
import AdminInnerCirclePage from "./pages/AdminInnerCirclePage";
import AdminEventsPage from "./pages/AdminEventsPage";
import VipEventsPage from "./pages/VipEventsPage";
import WholesalePage from "./pages/WholesalePage";



import WholesaleLoginPage from "./pages/WholesaleLoginPage";
import WholesaleDashboard from "./pages/WholesaleDashboard";
import WholesaleCatalog from "./pages/WholesaleCatalog";
import WholesaleOrderPage from "./pages/WholesaleOrderPage";
import WholesaleOrderHistory from "./pages/WholesaleOrderHistory";
import WholesaleSettings from "./pages/WholesaleSettings";
import WholesalePriceList from "./pages/WholesalePriceList";
import WholesaleCreditPage from "./pages/WholesaleCreditPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsPage from "./pages/TermsPage";
import ReturnsPage from "./pages/ReturnsPage";
import AgeVerificationPage from "./pages/AgeVerificationPage";
import AccessibilityPage from "./pages/AccessibilityPage";
import FAQPage from "./pages/FAQPage";
import DirectoryPage from "./pages/DirectoryPage";
import NotFound from "./pages/NotFound";



const queryClient = new QueryClient();

// Wrapper to conditionally show chat widget (hide on admin/wholesale portal pages)
function ChatWidgetWrapper() {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/admin');
  const isWholesalePortal = location.pathname.startsWith('/wholesale/portal');
  
  if (isAdminPage || isWholesalePortal) return null;
  return <ChatWidget />;
}

const App = () => (
  <ThemeProvider defaultTheme="dark">
    <AuthProvider>
      <SubscriptionProvider>
        <CartProvider>
          <WishlistProvider>
            <WholesaleAuthProvider>
              <QueryClientProvider client={queryClient}>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <Routes>
                      <Route path="/" element={<Index />} />
                      <Route path="/product/:handle" element={<ProductPage />} />
                      <Route path="/collections/:handle" element={<CollectionPage />} />
                      <Route path="/shop" element={<ShopPage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route path="/checkout" element={<CheckoutPage />} />
                      <Route path="/order-confirmation" element={<OrderConfirmation />} />
                      <Route path="/pairing-guide" element={<PairingGuide />} />
                      <Route path="/membership" element={<MembershipPage />} />
                      <Route path="/cigar-club" element={<CigarClub />} />
                      <Route path="/subscribe" element={<CigarClub />} />

                      <Route path="/store-locator" element={<StoreLocator />} />
                      <Route path="/our-craft" element={<CraftPage />} />
                      <Route path="/craft" element={<CraftPage />} />
                      <Route path="/philanthropy" element={<PhilanthropyPage />} />
                      <Route path="/experience" element={<ExperiencePage />} />
                      <Route path="/contact" element={<ContactPage />} />
                      <Route path="/shipping" element={<ShippingPage />} />
                      <Route path="/wishlist" element={<WishlistPage />} />
                      <Route path="/orders" element={<OrdersPage />} />
                      <Route path="/rewards" element={<RewardsPage />} />
                      <Route path="/gift-cards" element={<GiftCardsPage />} />
                      {/* Legal / Policy Pages */}
                      <Route path="/privacy" element={<PrivacyPolicyPage />} />
                      <Route path="/terms" element={<TermsPage />} />
                      <Route path="/returns" element={<ReturnsPage />} />
                      <Route path="/age-verification" element={<AgeVerificationPage />} />
                      <Route path="/accessibility" element={<AccessibilityPage />} />
                      <Route path="/faq" element={<FAQPage />} />
                      <Route path="/directory" element={<DirectoryPage />} />
                      <Route path="/vip-events" element={<VipEventsPage />} />

                      {/* Customer Account */}
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/account" element={<AccountDashboard />} />
                      <Route path="/account/orders" element={<AccountOrders />} />
                      <Route path="/account/addresses" element={<AccountAddresses />} />
                      <Route path="/account/loyalty" element={<AccountLoyalty />} />
                      <Route path="/account/gift-cards" element={<AccountGiftCards />} />
                      <Route path="/account/subscription" element={<AccountSubscription />} />
                      <Route path="/account/referral" element={<AccountReferralPage />} />
                      {/* Admin */}


                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/admin/orders" element={<AdminOrdersPage />} />
                      <Route path="/admin/shipments" element={<AdminShipmentsPage />} />
                      <Route path="/admin/reviews" element={<AdminReviewsPage />} />
                      <Route path="/admin/discounts" element={<AdminDiscountsPage />} />
                      <Route path="/admin/inventory" element={<AdminInventoryPage />} />
                      <Route path="/admin/gift-cards" element={<AdminGiftCardsPage />} />
                      <Route path="/admin/loyalty" element={<AdminLoyaltyPage />} />
                      <Route path="/admin/questions" element={<AdminQuestionsPage />} />
                      <Route path="/admin/customers" element={<AdminCustomersPage />} />
                      <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
                      <Route path="/admin/wholesale" element={<AdminWholesalePage />} />
                      <Route path="/admin/messages" element={<AdminMessagesPage />} />
                      <Route path="/admin/inner-circle" element={<AdminInnerCirclePage />} />
                      <Route path="/admin/events" element={<AdminEventsPage />} />
                      {/* Wholesale / B2B */}

                      <Route path="/wholesale" element={<WholesalePage />} />
                      <Route path="/wholesale/login" element={<WholesaleLoginPage />} />
                      <Route path="/wholesale/portal" element={<WholesaleDashboard />} />
                      <Route path="/wholesale/portal/catalog" element={<WholesaleCatalog />} />
                      <Route path="/wholesale/portal/order" element={<WholesaleOrderPage />} />
                      <Route path="/wholesale/portal/orders" element={<WholesaleOrderHistory />} />
                      <Route path="/wholesale/portal/price-list" element={<WholesalePriceList />} />
                      <Route path="/wholesale/portal/credit" element={<WholesaleCreditPage />} />
                      <Route path="/wholesale/portal/settings" element={<WholesaleSettings />} />

                      <Route path="*" element={<NotFound />} />
                    </Routes>
                    <ChatWidgetWrapper />
                  </BrowserRouter>
                </TooltipProvider>
              </QueryClientProvider>
            </WholesaleAuthProvider>
          </WishlistProvider>
        </CartProvider>
      </SubscriptionProvider>
    </AuthProvider>
  </ThemeProvider>
);

export default App;

