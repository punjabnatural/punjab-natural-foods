import { redirect } from 'next/navigation';

export const metadata = { title: 'Pure Honey', description: 'Shop raw, unfiltered honey from Punjab Natural Foods.' };

export default function HoneyPage() {
  redirect('/shop?category=pure-honey');
}
