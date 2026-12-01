import { api } from '@/services/api';
import { Icon } from '@/components/ui';
import ContactForm from '@/components/ContactForm';

export const metadata = {
  title: 'Contact Punjab Natural Foods',
  description: 'Get in touch with Punjab Natural Foods about raw honey, organic butter, orders and nationwide delivery.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const settings = await api.settings().catch(() => null);
  const phone = settings?.contactPhone || '+92 300 0000000';
  const email = settings?.contactEmail || 'hello@punjabnaturalfoods.com';
  const digits = (settings?.whatsappNumber || '').replace(/\D/g, '');

  return (
    <>
      <section className="bg-ink py-14 text-center text-white">
        <div className="container-x">
          <p className="eyebrow">We are here to help</p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">Contact us</h1>
          <p className="mx-auto mt-4 max-w-xl text-white/65">Questions about an order or our products? Send us a message and our team will get back to you.</p>
        </div>
      </section>
      <section className="container-x grid gap-8 py-section sm:py-section-lg lg:grid-cols-[.8fr_1.2fr]">
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-6 shadow-soft">
            <h2 className="font-serif text-xl font-semibold">Get in touch</h2>
            <ul className="mt-5 space-y-5 text-sm">
              <li className="flex items-center gap-3"><Icon name="phone" className="text-gold-dark" /><a className="hover:text-gold-dark" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></li>
              <li className="flex items-center gap-3"><Icon name="mail" className="text-gold-dark" /><a className="break-all hover:text-gold-dark" href={`mailto:${email}`}>{email}</a></li>
              <li className="flex items-center gap-3"><Icon name="truck" className="text-gold-dark" /><span>Nationwide delivery · Cash on delivery</span></li>
            </ul>
            {digits.length >= 10 && <a className="btn-outline mt-6 w-full" href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp</a>}
          </div>
          <div className="rounded-2xl bg-gold-soft p-6">
            <p className="font-serif text-lg font-semibold">Need help with an order?</p>
            <p className="mt-2 text-sm leading-relaxed text-ink/65">Include your order number in your message so we can help you faster.</p>
          </div>
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-soft sm:p-9">
          <h2 className="font-serif text-2xl font-semibold">Send us a message</h2>
          <p className="mt-2 text-sm text-ink/60">We usually respond as soon as possible during business hours.</p>
          <div className="mt-7"><ContactForm /></div>
        </div>
      </section>
    </>
  );
}
