import { dateTime, money, STATUS_LABELS } from '@/services/format';

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export function StatusTimeline({ status }) {
  if (status === 'cancelled') {
    return <p role="status" className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-semibold text-bad">This order was cancelled.</p>;
  }
  const idx = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {STEPS.map((s, i) => (
        <li key={s} className="text-center" aria-current={i === idx ? 'step' : undefined}>
          <div className="relative flex items-center justify-center">
            <span className={`z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i <= idx ? 'bg-gold text-ink' : 'bg-ink/10 text-ink/40'}`}>{i < idx ? '✓' : i + 1}</span>
            {i > 0 && <span className={`absolute right-1/2 top-1/2 h-0.5 w-full -translate-y-1/2 ${i <= idx ? 'bg-gold' : 'bg-ink/10'}`} />}
          </div>
          <span className={`mt-2 block text-[10px] font-semibold uppercase tracking-wide sm:text-xs ${i <= idx ? 'text-ink' : 'text-ink/40'}`}>{STATUS_LABELS[s]}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderBreakdown({ order }) {
  return (
    <div>
      <ul className="divide-y divide-ink/10 text-sm">
        {order.items.map((it, i) => (
          <li key={i} className="flex justify-between gap-4 py-3">
            <span><span className="block font-medium">{it.product_name}</span><span className="text-xs text-ink/55">{it.variant_label} × {it.quantity}</span></span>
            <span className="font-semibold">{money(it.line_total)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-ink/60">Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
        {(order.discountAmount ?? 0) > 0 && <div className="flex justify-between text-ok"><dt>Discount {order.discountCode ? `(${order.discountCode})` : ''}</dt><dd>- {money(order.discountAmount)}</dd></div>}
        <div className="flex justify-between"><dt className="text-ink/60">Delivery</dt><dd>{order.shippingFee === 0 ? 'Free' : money(order.shippingFee)}</dd></div>
        <div className="flex items-baseline justify-between pt-2"><dt className="font-semibold">Total (Cash on Delivery)</dt><dd className="text-2xl font-bold">{money(order.total)}</dd></div>
      </dl>
      {order.createdAt && <p className="mt-4 text-xs text-ink/50">Placed {dateTime(order.createdAt)}</p>}
    </div>
  );
}
