'use client';

import { useState } from 'react';
import { useAdminQuery, qs } from '@/hooks/useAdminQuery';
import { Empty, ErrorBox, Loading, PageHeader, Pagination } from '@/components/admin/AdminUI';
import { dateTime } from '@/services/format';

export default function MessagesPage() {
  const [view, setView] = useState('messages');
  const [messagePage, setMessagePage] = useState(1);
  const [subscriberPage, setSubscriberPage] = useState(1);
  const messages = useAdminQuery(`messages${qs({ page: messagePage, limit: 20 })}`);
  const subscribers = useAdminQuery(`subscribers${qs({ page: subscriberPage, limit: 20 })}`);
  const current = view === 'messages' ? messages : subscribers;

  return (
    <>
      <PageHeader title="Messages & subscribers" subtitle="Read-only contact messages and newsletter sign-ups." />
      <div className="mb-4 flex gap-2" role="tablist" aria-label="Inbox view">
        <button role="tab" aria-selected={view === 'messages'} onClick={() => setView('messages')} className={`rounded-full px-4 py-2 text-sm font-semibold ${view === 'messages' ? 'bg-ink text-white' : 'bg-white hover:bg-gold-soft'}`}>Contact messages</button>
        <button role="tab" aria-selected={view === 'subscribers'} onClick={() => setView('subscribers')} className={`rounded-full px-4 py-2 text-sm font-semibold ${view === 'subscribers' ? 'bg-ink text-white' : 'bg-white hover:bg-gold-soft'}`}>Newsletter subscribers</button>
      </div>
      <div className="a-card overflow-hidden">
        {current.loading && !current.data ? <Loading /> : current.error ? <div className="p-4"><ErrorBox error={current.error} onRetry={current.reload} /></div> : current.data.items.length === 0 ? <Empty title={view === 'messages' ? 'No messages yet' : 'No subscribers yet'} /> : view === 'messages' ? (
          <div className="divide-y divide-neutral-200">
            {current.data.items.map((message) => (
              <article key={message.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="font-semibold">{message.name}</h2><time className="text-xs text-neutral-500">{dateTime(message.created_at)}</time></div>
                <a href={`mailto:${message.email}`} className="mt-1 inline-block text-sm text-gold-dark hover:underline">{message.email}</a>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-neutral-700">{message.message}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-neutral-50"><tr><th className="a-th">Email</th><th className="a-th">Subscribed</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">{current.data.items.map((subscriber) => <tr key={subscriber.id}><td className="a-td"><a href={`mailto:${subscriber.email}`} className="hover:text-gold-dark">{subscriber.email}</a></td><td className="a-td text-neutral-500">{dateTime(subscriber.created_at)}</td></tr>)}</tbody>
          </table></div>
        )}
        {current.data && <Pagination pagination={current.data.pagination} onPage={view === 'messages' ? setMessagePage : setSubscriberPage} />}
      </div>
    </>
  );
}
