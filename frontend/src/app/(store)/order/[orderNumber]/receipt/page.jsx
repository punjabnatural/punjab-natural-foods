'use client';

import { use, useEffect, useState } from 'react';
import { api } from '@/services/api';
import Receipt from '@/components/Receipt';

export default function CustomerReceiptPage({ params }) {
  const { orderNumber } = use(params);
  const [phone, setPhone] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let savedPhone = '';
    try {
      const recentOrder = JSON.parse(sessionStorage.getItem('pureharvest-last-order') || 'null');
      if (recentOrder?.orderNumber === orderNumber) savedPhone = recentOrder.phone || '';
    } catch {
      savedPhone = '';
    }

    setPhone(savedPhone);
    if (!savedPhone) {
      setLoading(false);
      return () => { active = false; };
    }
    api.orderReceipt(orderNumber, savedPhone)
      .then((receipt) => { if (active) setData(receipt); })
      .catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [orderNumber]);

  async function verifyPhone(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      setData(await api.orderReceipt(orderNumber, phone));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="container-x py-20 text-center">Loading your receipt…</div>;

  if (!data) {
    return (
      <main className="container-x py-12">
        <form onSubmit={verifyPhone} className="mx-auto max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-soft">
          <h1 className="font-serif text-2xl font-semibold">View your receipt</h1>
          <p className="text-sm text-ink/65">Enter the phone number used for this order to verify your receipt.</p>
          <label className="block text-sm font-medium" htmlFor="receipt-phone">Phone number</label>
          <input id="receipt-phone" type="tel" required autoComplete="tel" className="a-input" value={phone} onChange={(event) => setPhone(event.target.value)} />
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button type="submit" className="a-btn-gold w-full" disabled={loading}>Verify and view receipt</button>
        </form>
      </main>
    );
  }

  return (
    <main className="container-x py-8">
      <div className="receipt-print-controls mx-auto mb-4 flex max-w-[80mm] justify-end">
        <button type="button" className="a-btn-gold" onClick={() => window.print()}>Print receipt</button>
      </div>
      <div className="receipt-print-root">
        <Receipt order={data.order} company={data.company} />
      </div>
    </main>
  );
}
