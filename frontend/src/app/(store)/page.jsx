import Link from 'next/link';
import { api } from '@/services/api';
import ProductCard from '@/components/ProductCard';
import Newsletter from '@/components/Newsletter';
import HeroSlider from '@/components/HeroSlider';
import SpotlightProduct from '@/components/SpotlightProduct';
import StatsSection from '@/components/StatsSection';
import ReviewSection from '@/components/ReviewSection';
import { TrendingPopup } from '@/components/StorefrontExtras';
import { Icon, Reveal, SmartImage } from '@/components/ui';

export const revalidate = 30;

const trustItems = [
  { icon: 'leaf', title: '100% Pure & Raw', text: 'Never heated, blended or diluted. Nothing added, nothing taken away.' },
  { icon: 'flask', title: 'Lab Tested', text: 'Every batch is tested for purity and quality before it reaches you.' },
  { icon: 'shield', title: 'Farm Fresh', text: 'Sourced directly from trusted apiaries and dairy farms.' },
];

const fallbackCampaigns = [
  { eyebrow: 'For your morning', headline: 'Make breakfast a little more special.', subtext: 'Pair raw honey with rich, grass-fed butter for a naturally good start.', image_url: '/images/hero/hero-3.jpg', button_link: '/shop?category=organic-butter', button_text: 'Shop breakfast' },
  { eyebrow: 'For your gift table', headline: 'A thoughtful gift, made to be shared.', subtext: 'Explore gift-ready pairings for family, friends and every celebration.', image_url: '/images/hero/hero-3.jpg', button_link: '/shop?category=gift-sets', button_text: 'Explore gift sets' },
];

const fallbackReviews = [];

export default async function HomePage() {
  const [home, banners, categories, campaigns, reviews] = await Promise.all([
    api.home().catch(() => ({ featured: [], settings: null })),
    api.banners().catch(() => []),
    api.categories().catch(() => []),
    api.campaigns().catch(() => null),
    api.reviews().catch(() => fallbackReviews),
  ]);
  const featured = home.featured || [];
  const spotlightCandidate = featured.find((product) => product.sale_ends_at) || featured[0];
  const spotlight = spotlightCandidate ? await api.product(spotlightCandidate.slug).catch(() => null) : null;
  const settings = home.settings || {};
  const campaignItems = campaigns === null ? fallbackCampaigns : campaigns;

  return (
    <>
      <HeroSlider slides={banners} />

      <section className="border-b border-ink/10 bg-white">
        <div className="container-x grid gap-px sm:grid-cols-3">
          {trustItems.map((item, index) => (
            <Reveal key={item.title} delay={index * 80} className="flex items-start gap-4 py-8 sm:px-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/50 bg-gold-soft text-gold-dark"><Icon name={item.icon} size={26} /></span>
              <div><h2 className="font-serif text-lg font-semibold">{item.title}</h2><p className="mt-1 text-sm text-ink/60">{item.text}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-x py-section sm:py-section-lg">
        <Reveal className="text-center">
          <p className="eyebrow">Find your favourites</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Shop by category</h2>
          <div className="gold-rule" />
        </Reveal>
        {categories.length > 0 ? (
          <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category, index) => (
              <Reveal key={category.id} delay={index * 60} className="text-center">
                <Link href={`/shop?category=${encodeURIComponent(category.slug)}`} className="group mx-auto block max-w-48">
                  <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-full border border-gold/20 bg-gold-soft shadow-soft transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
                    <SmartImage src={category.image_url} alt={category.name} sizes="(max-width: 640px) 40vw, 18vw" className="transition duration-700 group-hover:scale-105" />
                  </div>
                  <h3 className="mt-4 font-serif text-base font-semibold transition group-hover:text-gold-dark sm:text-lg">{category.name}</h3>
                  <p className="mt-1 text-xs text-ink/50">{category.product_count} products</p>
                </Link>
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="mt-10 text-center text-sm text-ink/55">Our collections are being refreshed. Please check back soon.</p>
        )}
      </section>

      <section className="bg-white py-section sm:py-section-lg">
        <div className="container-x">
          <Reveal className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
            <div><p className="eyebrow">Customer favourites</p><h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Trending now</h2></div>
            <Link href="/shop" className="btn-outline">View all products <Icon name="arrow" size={16} /></Link>
          </Reveal>
          {featured.length === 0 ? (
            <p className="mt-12 rounded-2xl bg-cream p-10 text-center text-ink/60">Products are on their way. Please check back soon.</p>
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featured.slice(0, 4).map((product, index) => (
                <Reveal key={product.id} delay={index * 70}><ProductCard product={product} priority={index < 2} /></Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <StatsSection stats={settings.stats} />

      {spotlight && <SpotlightProduct product={spotlight} />}

      {campaignItems.length > 0 && <section className="container-x py-section sm:py-section-lg">
        <Reveal className="mb-10 text-center">
          <p className="eyebrow">Made for every day</p>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Goodness for every occasion</h2>
          <div className="gold-rule" />
        </Reveal>
        <div className="grid gap-5 lg:grid-cols-2">
          {campaignItems.map((campaign, index) => (
            <Reveal key={campaign.eyebrow} delay={index * 100} className="group relative isolate flex min-h-[330px] items-end overflow-hidden rounded-3xl bg-ink p-7 text-white sm:min-h-[390px] sm:p-10">
              <SmartImage src={campaign.image_url} alt="" sizes="(max-width: 1024px) 100vw, 50vw" className="absolute inset-0 -z-20 opacity-45 transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
              <div className="max-w-md">
                <p className="eyebrow">{campaign.eyebrow}</p>
                <h3 className="mt-3 font-serif text-2xl font-semibold sm:text-3xl">{campaign.headline}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">{campaign.subtext}</p>
                <Link href={campaign.button_link || '/shop'} className="btn-gold mt-6">{campaign.button_text || 'Shop now'} <Icon name="arrow" size={16} /></Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>}

      <ReviewSection reviews={reviews} products={featured} />

      <section className="bg-white py-section sm:py-section-lg">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <Reveal className="relative mx-auto w-full max-w-xl">
            <div className="absolute -bottom-4 -left-4 h-2/3 w-2/3 rounded-3xl border border-gold/50" />
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-cream shadow-lift">
              <SmartImage src="/images/hero/hero-3.jpg" alt="Raw honey and organic butter from Punjab Natural Foods" sizes="(max-width: 1024px) 100vw, 50vw" />
            </div>
          </Reveal>
          <Reveal>
            <p className="eyebrow">Our story</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">From trusted farms to your family table</h2>
            <p className="mt-5 leading-relaxed text-ink/65">{settings.aboutText || 'Punjab Natural Foods brings raw honey and organic butter from trusted local farms. We believe great food starts with honest ingredients, careful sourcing and a little patience.'}</p>
            <p className="mt-4 leading-relaxed text-ink/65">Every order is packed with care and delivered nationwide, with the convenience of cash on delivery.</p>
            <Link href="/shop" className="btn-dark mt-7">Explore the collection <Icon name="arrow" size={16} /></Link>
          </Reveal>
        </div>
      </section>

      <section className="bg-gold-soft py-section sm:py-section-lg">
        <div className="container-x text-center">
          <Reveal>
            <p className="eyebrow">Stay in the hive</p>
            <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">A little goodness in your inbox</h2>
            <p className="mx-auto mt-4 max-w-md text-ink/70">Seasonal harvests, recipes and occasional offers. No noise, just the good stuff.</p>
            <div className="mt-8"><Newsletter /></div>
          </Reveal>
        </div>
      </section>

      <TrendingPopup products={featured} />
    </>
  );
}
