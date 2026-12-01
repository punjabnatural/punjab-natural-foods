import { CartProvider } from '@/hooks/useCart';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { WhatsAppButton } from '@/components/StorefrontExtras';
import { api } from '@/services/api';

export default async function StoreLayout({ children }) {
  const settings = await api.settings().catch(() => null);
  return (
    <CartProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-ink">Skip to content</a>
      <Header settings={settings} />
      <CartDrawer />
      <main id="main">{children}</main>
      <Footer settings={settings} />
      <WhatsAppButton number={settings?.whatsappNumber} />
    </CartProvider>
  );
}
