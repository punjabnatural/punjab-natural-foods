import '@/styles/globals.css';
import { SITE_URL } from '@/services/format';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Punjab Natural Foods | Raw Honey & Organic Butter', template: '%s | Punjab Natural Foods' },
  description: 'Punjab Natural Foods brings raw honey and organic butter to Pakistan. Shop at punjabnaturalfoods.com for farm-sourced goodness.',
  openGraph: { type: 'website', siteName: 'Punjab Natural Foods', locale: 'en_PK' },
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
