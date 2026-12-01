import { ToastProvider } from '@/components/admin/AdminUI';

export const metadata = {
  title: { default: 'Admin', template: '%s | PureHarvest Admin' },
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }) {
  return <ToastProvider>{children}</ToastProvider>;
}
