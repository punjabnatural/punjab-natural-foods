'use client';

import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { Logo } from '@/components/ui';

function displayDate(value) {
  if (!value) return '—';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const date = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
  return `${date.year}-${date.month}-${date.day}`;
}

function amount(value) {
  return Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 });
}

export default function ShippingLabel({ order, items = order?.items || [], company = {}, paper = 'a5', onAssetsReady }) {
  const secondaryBarcode = useRef(null);
  const trackingNumber = String(order?.tracking_number || order?.order_number || order?.orderNumber || '');

  useEffect(() => {
    const options = {
      format: 'CODE128',
      displayValue: true,
      font: 'Arial',
      fontSize: 13,
      height: 48,
      margin: 2,
    };
    if (secondaryBarcode.current) JsBarcode(secondaryBarcode.current, trackingNumber, options);
    onAssetsReady?.();
  }, [trackingNumber, onAssetsReady]);

  const orderNumber = String(order?.order_number || order?.orderNumber || '');
  const totalQuantity = items.reduce((sum, item) => sum + Number(item.quantity || item.qty || 0), 0);
  const totalWeight = items.reduce((sum, item) => (
    sum + Number(item.weight_kg ?? item.weightKg ?? 0.5) * Number(item.quantity || item.qty || 0)
  ), 0);
  const description = items.map((item) => `${item.product_name || item.name || ''} - X${Number(item.quantity || item.qty || 0)}`).join(', ');
  const amountDue = amount(order?.total);
  const companyName = company.companyName || company.storeName || 'Punjab Natural Foods';

  return (
    <article className="shipping-label-paper" data-paper={paper}>
      <table className="shipping-label-grid">
        <colgroup>{Array.from({ length: 10 }, (_, index) => <col key={index} />)}</colgroup>
        <tbody>
          <tr className="shipping-label-top">
            <td colSpan={2} className="shipping-label-logo"><Logo /></td>
            <td colSpan={3} className="shipping-label-meta">
              <table><tbody>
                <tr><th>Date</th><td>{displayDate(order?.created_at || order?.createdAt)}</td></tr>
                <tr><th>Service</th><td>COD</td></tr>
                <tr><th>Origin</th><td>{company.companyCity || '—'}</td></tr>
              </tbody></table>
            </td>
            <td colSpan={5} className="shipping-label-destination">
              <table><tbody>
                <tr><th>COD Amount:</th><td className="shipping-label-cod">Rs: {amountDue}</td></tr>
                <tr><th>Destination:</th><td>{order?.city || '—'}</td></tr>
              </tbody></table>
            </td>
          </tr>

          <tr className="shipping-label-headings">
            <th colSpan={5}>Shipper</th>
            <th colSpan={5}>Consignee</th>
          </tr>
          <tr>
            <th colSpan={2}>Company Name:</th><td colSpan={3}>{companyName}</td>
            <th colSpan={2}>Name:</th><td colSpan={3}>{order?.customer_name || order?.customerName || '—'}</td>
          </tr>
          <tr>
            <th colSpan={2}>Phone No.:</th><td colSpan={3}>{company.companyPhone || '—'}</td>
            <th colSpan={2}>Phone No.:</th><td colSpan={3}>{order?.phone || '—'}</td>
          </tr>
          <tr>
            <th colSpan={2}>Address:</th><td colSpan={3}>{company.companyAddress || '—'}</td>
            <th colSpan={2}>Address:</th><td colSpan={3}>{[order?.address, order?.city].filter(Boolean).join(', ') || '—'}</td>
          </tr>
          <tr>
            <th colSpan={2}>Reference No. #</th><td>{orderNumber}</td><td colSpan={2}>Order ID = {orderNumber}</td>
            <td colSpan={5} rowSpan={2} className="shipping-label-barcode shipping-label-barcode-secondary"><svg ref={secondaryBarcode} aria-label={`Code 128 tracking barcode ${trackingNumber}`} /></td>
          </tr>
          <tr>
            <th colSpan={2}>COD Amount</th><td>Rs: {amountDue}</td>
            <td>Weight = {totalWeight.toLocaleString('en', { maximumFractionDigits: 2 })} Kg</td>
            <td>Quantity = {totalQuantity}</td>
          </tr>
          <tr>
            <th colSpan={2}>Product Description:</th><td colSpan={8}>{description || '—'}</td>
          </tr>
          <tr>
            <th colSpan={2}>Special Instruction:</th><td colSpan={8}>{order?.instructions || order?.notes || '—'}</td>
          </tr>
          <tr className="shipping-label-footer">
            <td colSpan={10}>Punjab Natural Foods | punjabnaturalfoods.com</td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}
