import Link from 'next/link';
import { api } from '@/services/api';
import ProductCard from '@/components/ProductCard';
import Newsletter from '@/components/Newsletter';
import { Icon, Reveal, Stars } from '@/components/ui';

export const revalidate = 30;

const badges = [
  { icon: 'leaf', title: '100% Pure & Raw', text: 'Never heated, blended or diluted. Nothing added, nothing taken away.' },
  { icon: 'flask', title: 'Lab Tested', text: 'Every batch is tested for purity and quality before it reaches you.' },
  { icon: 'shield', title: 'Farm Fresh', text: 'Sourced directly from trusted apiaries and dairy farms, bottled in small batches.' },
];

const reasons = [
  { icon: 'leaf', title: 'Ethically Sourced', text: 'We work directly with beekeepers and farmers who care for their land and animals.' },
  { icon: 'flask', title: 'Transparent Quality', text: 'Clear labelling, honest ingredients and batch testing you can trust.' },
  { icon: 'truck', title: 'Fresh to Your Door', text: 'Packed to order and delivered nationwide. Pay in cash when it arrives.' },
  { icon: 'shield', title: 'Gift-Ready Packaging', text: 'Premium jars and boxes that look as good as the contents taste.' },
];

const testimonials = [
  { name: 'Ayesha K.', city: 'Lahore', text: 'The wildflower honey is unlike anything from the supermarket. Rich, fragrant and truly raw. We are on our third jar.' },
  { name: 'Hamza R.', city: 'Karachi', text: 'The grass-fed butter makes my morning toast. Delivery was quick and the packaging was beautiful. Ordered the Gold Duo as a gift.' },
  { name: 'Sana M.', city: 'Islamabad', text: 'Finally a brand I can trust. Cash on delivery made it easy to try, and the quality convinced my whole family.' },
];

export default async function HomePage() {
  const data = await api.home().catch(() => ({ featured: [] }));

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-gold/10 blur-3xl" />
        <div className="container-x grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <p className="eyebrow">Raw Honey · Organic Butter</p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl lg:text-6xl">
              Pure Nature.<br /><span className="text-gold">Premium Goodness.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-white/70 sm:text-lg">
              Small-batch raw honey and grass-fed organic butter, sourced from trusted farms and delivered fresh to your table. Nothing added. Nothing hidden.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href="/shop" className="btn-gold px-8 py-3.5">Shop Now <Icon name="arrow" size={16} /></Link>
              <Link href="/shop?category=combo-packages" className="btn-outline-light px-8 py-3.5">Explore Gift Sets</Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-white/60">
              <span className="flex items-center gap-2"><Icon name="check" size={16} className="text-gold" />Cash on delivery</span>
              <span className="flex items-center gap-2"><Icon name="check" size={16} className="text-gold" />Lab tested batches</span>
              <span className="flex items-center gap-2"><Icon name="check" size={16} className="text-gold" />Nationwide delivery</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl animate-fade-in">
            <div className="absolute inset-6 rounded-full border border-gold/30" />
            <div className="relative aspect-square overflow-hidden rounded-[2rem] shadow-lift ring-1 ring-gold/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hero.svg" alt="Punjab Natural Foods raw honey jar and organic butter block" className="h-full w-full object-cover" fetchPriority="high" />
            </div>
          </div>
        </div>
      </section>

      {/* Trust badges */}
      <section className="border-b border-ink/10 bg-white">
        <div className="container-x grid gap-px sm:grid-cols-3">
          {badges.map((b, i) => (
            <Reveal key={b.title} delay={i * 80} className="flex items-start gap-4 py-8 sm:px-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-gold-soft text-gold-dark"><Icon name={b.icon} size={26} /></span>
              <div><h3 className="font-serif text-lg font-semibold">{b.title}</h3><p className="mt-1 text-sm text-ink/60">{b.text}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-x py-20">
        <Reveal className="text-center">
          <p className="eyebrow">Our Bestsellers</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Featured Products</h2>
          <div className="gold-rule" />
        </Reveal>
        {data.featured.length === 0 ? (
          <p className="mt-12 text-center text-ink/60">Products are on their way. Please check back soon.</p>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {data.featured.map((p, i) => (
              <Reveal key={p.id} delay={i * 80}><ProductCard product={p} priority={i < 2} /></Reveal>
            ))}
          </div>
        )}
        <div className="mt-12 text-center"><Link href="/shop" className="btn-dark">View All Products</Link></div>
      </section>

      {/* Why choose us */}
      <section className="bg-ink py-20 text-white">
        <div className="container-x">
          <Reveal className="text-center">
            <p className="eyebrow">Why Punjab Natural Foods</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Why Choose Us</h2>
            <div className="gold-rule" />
          </Reveal>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map((r, i) => (
              <Reveal key={r.title} delay={i * 80} className="rounded-2xl border border-white/10 bg-white/[.03] p-7 transition hover:border-gold/50">
                <span className="text-gold"><Icon name={r.icon} size={30} /></span>
                <h3 className="mt-5 font-serif text-xl font-semibold">{r.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{r.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container-x py-20">
        <Reveal className="text-center">
          <p className="eyebrow">Kind Words</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">What Our Customers Say</h2>
          <div className="gold-rule" />
        </Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 80} className="flex flex-col rounded-2xl bg-white p-8 shadow-soft">
              <Stars />
              <p className="mt-5 flex-1 font-serif text-lg italic leading-relaxed">“{t.text}”</p>
              <div className="mt-6 border-t border-ink/10 pt-5 text-sm"><span className="font-semibold">{t.name}</span><span className="text-ink/50"> · {t.city}</span></div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-gold-soft py-20">
        <div className="container-x text-center">
          <Reveal>
            <p className="eyebrow">Stay in the Hive</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Join Our Newsletter</h2>
            <p className="mx-auto mt-4 max-w-md text-ink/70">Seasonal harvests, recipes and exclusive offers, delivered occasionally and never spammed.</p>
            <div className="mt-8"><Newsletter /></div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
