import { ToastProvider } from '@/components/admin/AdminUI';

export const metadata = {
  title: { default: 'Admin', template: '%s | Punjab Natural Foods Admin' },
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }) {
  return <ToastProvider>{children}</ToastProvider>;
}
