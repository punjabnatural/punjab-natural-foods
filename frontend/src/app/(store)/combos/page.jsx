import { redirect } from 'next/navigation';

export const metadata = { title: 'Combo Packages', description: 'Discover gift-ready honey and butter combo packages.' };

export default function CombosPage() {
  redirect('/shop?category=combo-packages');
}
