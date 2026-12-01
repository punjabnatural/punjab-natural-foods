import { redirect } from 'next/navigation';

export const metadata = { title: 'Organic Butter', description: 'Shop grass-fed organic butter from Punjab Natural Foods.' };

export default function ButterPage() {
  redirect('/shop?category=organic-butter');
}
