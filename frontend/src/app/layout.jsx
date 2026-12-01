import '@/styles/globals.css';
import { SITE_URL } from '@/services/format';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'PureHarvest | Premium Raw Honey & Organic Butter', template: '%s | PureHarvest' },
  description: 'Pure Nature. Premium Goodness. Shop raw, lab-tested honey and small-batch organic butter, delivered fresh with cash on delivery.',
  openGraph: { type: 'website', siteName: 'PureHarvest', locale: 'en_US' },
  icons: { icon: '/icon.svg' },
};

export const viewport = { themeColor: '#0B0B0B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
