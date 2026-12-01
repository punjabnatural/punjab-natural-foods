'use client';

import { useState } from 'react';
import { adminApi } from '@/services/api';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { Badge, Confirm, Empty, ErrorBox, Loading, PageHeader, Pagination, useToast } from '@/components/admin/AdminUI';
import { dateTime } from '@/services/format';
import { Stars } from '@/components/ui';
import { useAdminUser } from '@/components/admin/AdminUser';

const tone = { pending: 'gold', approved: 'green', rejected: 'red' };

export default function ReviewsPage() {
  const toast = useToast();
  const user = useAdminUser();
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useAdminQuery(`reviews${qs({ status, page, limit: 20 })}`);

  async function setReviewStatus(review, nextStatus) {
    try {
      await adminApi.patch(`reviews/${review.id}/status`, { status: nextStatus });
      toast(`Review ${nextStatus}`);
      reload();
    } catch (actionError) { toast(actionError.message, 'error'); }
  }

  async function removeReview() {
    if (!deleting) return;
    setBusy(true);
    try {
      await adminApi.del(`reviews/${deleting.id}`);
      toast('Review deleted');
      setDeleting(null);
      reload();
    } catch (actionError) { toast(actionError.message, 'error'); } finally { setBusy(false); }
  }

  function changeFilter(value) {
    setStatus(value);
    setPage(1);
  }

  return (
    <>
      <PageHeader title="Reviews" subtitle="Approve customer reviews before they appear publicly." />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Review status">
        {[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['', 'All']].map(([value, label]) => (
          <button key={label} role="tab" aria-selected={status === value} onClick={() => changeFilter(value)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${status === value ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-gold-soft'}`}>{label}</button>
        ))}
      </div>
      <div className="a-card overflow-hidden">
        {loading && !data ? <Loading /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.items.length === 0 ? <Empty title="No reviews here" text={status === 'pending' ? 'New submissions will appear in this list.' : 'Try a different status filter.'} /> : (
          <div className="divide-y divide-neutral-200">
            {data.items.map((review) => (
              <article key={review.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{review.name}</h2><Badge tone={tone[review.status]}>{review.status}</Badge></div>
                    <p className="mt-1 text-xs text-neutral-500"><a href={`mailto:${review.email}`} className="hover:text-gold-dark">{review.email}</a> · {dateTime(review.created_at)}</p>
                  </div>
                  <Stars n={Number(review.rating)} />
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-neutral-700">{review.body}</p>
                <p className="mt-2 text-xs text-neutral-500">Product: {review.product_name || review.product_bought || 'Not specified'}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {review.status !== 'approved' && <button className="a-btn-gold" onClick={() => setReviewStatus(review, 'approved')}>Approve</button>}
                  {review.status !== 'rejected' && <button className="a-btn-ghost" onClick={() => setReviewStatus(review, 'rejected')}>Reject</button>}
                  {review.status !== 'pending' && <button className="a-btn-ghost" onClick={() => setReviewStatus(review, 'pending')}>Return to pending</button>}
                  {user.role === 'admin' && <button className="a-btn-danger" onClick={() => setDeleting(review)}>Delete</button>}
                </div>
              </article>
            ))}
          </div>
        )}
        {data && <Pagination pagination={data.pagination} onPage={setPage} />}
      </div>
      {deleting && <Confirm title="Delete review?" message={`The review from ${deleting.name} will be permanently deleted.`} onCancel={() => setDeleting(null)} onConfirm={removeReview} busy={busy} />}
    </>
  );
}
