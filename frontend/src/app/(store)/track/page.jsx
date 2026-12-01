import { Suspense } from 'react';
import TrackForm from '@/components/TrackForm';

export const metadata = {
  title: 'Track Your Order',
  description: 'Check the delivery status of your Punjab Natural Foods order with your order number and phone number.',
};

export default function TrackPage() {
  return (
    <div className="container-x py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="text-center">
          <p className="eyebrow">Order Status</p>
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Track Your Order</h1>
          <p className="mt-3 text-ink/60">Enter the order number from your confirmation and the phone number you used at checkout.</p>
        </div>
        <Suspense fallback={<div className="skeleton mt-10 h-48" />}><TrackForm /></Suspense>
      </div>
    </div>
  );
}
