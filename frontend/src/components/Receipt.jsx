'use client';

import { useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import JsBarcode from 'jsbarcode';
import { SITE_URL, STATUS_LABELS } from '@/services/format';

const valueOrDash = (value) => value || '—';
const amount = (value) => `Rs. ${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;

function karachiDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-PK', {
    timeZone: 'Asia/Karachi',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function Receipt({ order, items = order?.items || [], company = {}, paper = 'thermal', onAssetsReady }) {
  const barcodeRef = useRef(null);
  const orderNumber = order?.order_number || order?.orderNumber || '';
  const trackPath = `/track?order=${encodeURIComponent(orderNumber)}`;
  const website = (company.companyWebsite || '').replace(/\/+$/, '');
  const trackUrl = `${website || SITE_URL}${trackPath}`;

  useEffect(() => {
    if (barcodeRef.current && orderNumber) {
      JsBarcode(barcodeRef.current, orderNumber, {
        format: 'CODE128',
        displayValue: true,
        font: 'monospace',
        fontSize: 12,
        height: 42,
        margin: 0,
      });
    }
    onAssetsReady?.();
  }, [orderNumber, onAssetsReady]);

  const orderDate = order?.created_at || order?.createdAt;
  const status = order?.status || '';
  const customerName = order?.customer_name || order?.customerName;
  const customerPhone = order?.phone || '';
  const customerEmail = order?.email || '';
  const shippingFee = Number(order?.shipping_fee ?? order?.shippingFee ?? 0);
  const discount = Number(order?.discount_amount ?? order?.discountAmount ?? 0);
  const subtotal = Number(order?.subtotal || 0);
  const total = Number(order?.total || 0);

  return (
    <article className="receipt-paper" data-paper={paper}>
      <header className="receipt-company">
        <p className="receipt-kicker">DELIVERY RECEIPT</p>
        <h1 className="receipt-company-name">{valueOrDash(company.companyName)}</h1>
        <p>{valueOrDash(company.companyWebsite)}</p>
        <p>PHONE: {valueOrDash(company.companyPhone)}</p>
        <p>WHATSAPP: {valueOrDash(company.whatsappNumber)}</p>
        <p>EMAIL: {valueOrDash(company.companyEmail)}</p>
        <p className="receipt-address">{valueOrDash(company.companyAddress)}</p>
      </header>

      <div className="receipt-divider" />
      <section className="receipt-order">
        <div><span>ORDER</span><strong>{valueOrDash(orderNumber)}</strong></div>
        <div><span>DATE / TIME (PKT)</span><strong>{karachiDate(orderDate)}</strong></div>
        <div><span>STATUS</span><strong className="receipt-status">{STATUS_LABELS[status] || valueOrDash(status)}</strong></div>
      </section>

      <div className="receipt-divider" />
      <section className="receipt-customer">
        <p className="receipt-section-title">CUSTOMER</p>
        <p>NAME: {valueOrDash(customerName)}</p>
        <p>PHONE: {valueOrDash(customerPhone)}</p>
        <p>EMAIL: {valueOrDash(customerEmail)}</p>
        <p>CITY: {valueOrDash(order?.city)}</p>
        <p>ADDRESS: {valueOrDash(order?.address)}</p>
        <p>NOTES: {valueOrDash(order?.instructions || order?.notes)}</p>
      </section>

      <div className="receipt-payment">CASH ON DELIVERY - UNPAID</div>
      <div className="receipt-divider" />
      <table className="receipt-items">
        <thead><tr><th>ITEM</th><th>QTY</th><th>PRICE</th><th>TOTAL</th></tr></thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={`${item.product_name || item.name}-${item.variant_label || item.variantLabel || ''}-${index}`}>
              <td>
                <span>{item.product_name || item.name}</span>
                {(item.variant_label || item.variantLabel) && <small>{item.variant_label || item.variantLabel}</small>}
              </td>
              <td>{item.quantity ?? item.qty}</td>
              <td>{amount(item.unit_price ?? item.price)}</td>
              <td>{amount(item.line_total ?? item.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="receipt-divider" />
      <dl className="receipt-totals">
        <div><dt>SUBTOTAL</dt><dd>{amount(subtotal)}</dd></div>
        {discount > 0 && <div><dt>DISCOUNT</dt><dd>- {amount(discount)}</dd></div>}
        <div><dt>DELIVERY</dt><dd>{shippingFee === 0 ? 'FREE' : amount(shippingFee)}</dd></div>
        <div className="receipt-total-due"><dt>TOTAL DUE ON DELIVERY</dt><dd>{amount(total)}</dd></div>
      </dl>

      <div className="receipt-code">
        <QRCodeSVG value={trackUrl} size={104} level="M" includeMargin />
        <p>SCAN TO TRACK ORDER</p>
      </div>
      <svg ref={barcodeRef} className="receipt-barcode" aria-label={`Code 128 barcode for ${orderNumber}`} />
      <footer className="receipt-thanks">THANK YOU FOR CHOOSING {String(company.companyName || '').toUpperCase()}!</footer>
    </article>
  );
}
