'use client';

import {
  BRAND,
  getMessages,
  translateCategoryName,
} from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';
import { SkeletonCard } from '@/components/ui/DesignPrimitives';
import { useAppStore } from '@/store/useAppStore';

export default function HomePage() {
  const locale = useAppStore((s) => s.locale);
  const t = getMessages(locale);

  const { data, isLoading } = useQuery({
    queryKey: ['storefront-home'],
    queryFn: () => api.getHome(),
  });

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [consent, setConsent] = useState(true);
  const [newsletterMsg, setNewsletterMsg] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  const heroBanner = data?.banners.find((b) => b.placement === 'HOME_HERO');
  const promoBanner = data?.banners.find((b) => b.placement === 'HOME_PROMO');

  const fourCoreCategories = (data?.categories ?? []).filter((c) =>
    ['women', 'men', 'unisex', 'accessories'].includes(c.slug),
  );

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    if (!consent || !newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      await api.subscribeNewsletter(newsletterEmail.trim());
      setNewsletterMsg('Welcome to Boutique Moments — your private dispatch is confirmed.');
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterMsg(err instanceof Error ? err.message : 'Unable to subscribe');
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div>
      {/* Section 03: Editorial Hero (650-760px Desktop, 560-640px Mobile) */}
      <section className="relative bg-beige/45 border-b border-borderWarm">
        <div className="atelier-container min-h-[580px] lg:min-h-[690px] py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <span className="inline-block text-xs tracking-[0.26em] uppercase text-champagne font-semibold">
              {t.home.heroEyebrow}
            </span>
            <h1 className="font-serif text-[38px] sm:text-[52px] lg:text-[64px] leading-[1.08] text-charcoal">
              {t.home.heroTitle}
            </h1>
            <p className="text-muted text-[15px] sm:text-base leading-relaxed max-w-lg">
              {t.home.heroSubtitle}
            </p>
            <p className="text-xs italic text-charcoal/75">{BRAND.tagline}</p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link href={heroBanner?.ctaUrl || '/new-arrivals'} className="btn-primary">
                {t.home.exploreCollection}
              </Link>
              <Link href="/about" className="btn-outline">
                {t.home.discoverStory}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative aspect-[3/4] sm:aspect-[16/10] lg:h-[580px] w-full bg-beige rounded-[4px] overflow-hidden border border-borderWarm">
              <img
                src={
                  heroBanner?.imageUrl ||
                  'http://localhost:4000/catalog/hero-boutique-moments.png'
                }
                alt="Aziyah Boutique — Boutique Moments editorial campaign"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 04: Featured Categories ("Explore Your Style" — 4 cards desktop / 2 cols mobile) */}
      <section className="atelier-container section-space">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-champagne mb-1.5">
              {t.home.featuredCategoriesEyebrow}
            </p>
            <h2 className="font-serif text-[28px] lg:text-[36px] text-charcoal">
              {t.home.featuredCategoriesTitle}
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-xs uppercase tracking-[0.16em] text-charcoal hover:text-champagne inline-flex items-center gap-1.5"
          >
            {t.home.viewAll} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {fourCoreCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${cat.slug}`}
              className="group luxury-card overflow-hidden hover:border-champagne"
            >
              <div className="aspect-[3/4] bg-beige/40 overflow-hidden">
                {cat.imageUrl && (
                  <img
                    src={cat.imageUrl}
                    alt={translateCategoryName(cat.slug, cat.name, locale)}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                )}
              </div>
              <div className="p-4 flex items-center justify-between">
                <span className="font-serif text-lg text-charcoal">
                  {translateCategoryName(cat.slug, cat.name, locale)}
                </span>
                <ArrowRight className="w-4 h-4 text-champagne" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 05: New Arrivals ("Just Arrived" — 4 cols desktop / 2 cols mobile) */}
      <section className="atelier-container pb-16 lg:pb-[96px]">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-champagne mb-1.5">
              {t.home.newArrivalsEyebrow}
            </p>
            <h2 className="font-serif text-[28px] lg:text-[36px] text-charcoal">
              {t.home.newArrivalsTitle}
            </h2>
          </div>
          <Link
            href="/new-arrivals"
            className="text-xs uppercase tracking-[0.16em] text-charcoal hover:text-champagne inline-flex items-center gap-1.5"
          >
            {t.home.viewAll} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : (data?.newArrivals ?? []).slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
        </div>
      </section>

      {/* Section 06: Editorial Campaign Banner ("The Art of Everyday Elegance") */}
      <section className="bg-beige/55 border-y border-borderWarm">
        <div className="atelier-container py-14 lg:py-20 grid md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-6 aspect-[16/10] bg-beige rounded-[4px] overflow-hidden border border-borderWarm">
            <img
              src="http://localhost:4000/catalog/women-ivory-dress.png"
              alt={t.home.editorialTitle}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-6 space-y-5 md:pl-6">
            <p className="text-xs uppercase tracking-[0.24em] text-champagne font-semibold">
              {t.home.editorialEyebrow}
            </p>
            <h2 className="font-serif text-[28px] lg:text-[36px] leading-tight text-charcoal">
              {t.home.editorialTitle}
            </h2>
            <p className="text-muted text-[15px] sm:text-base max-w-lg">
              {t.home.editorialDesc}
            </p>
            <Link href="/collections" className="btn-primary">
              {t.home.editorialCta}
            </Link>
          </div>
        </div>
      </section>

      {/* Section 07: Trending Collection ("Trending Now" carousel) */}
      <section className="atelier-container section-space">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-champagne mb-1.5">
              {t.home.trendingEyebrow}
            </p>
            <h2 className="font-serif text-[28px] lg:text-[36px] text-charcoal">
              {t.home.trendingTitle}
            </h2>
          </div>
          <Link
            href="/trending"
            className="text-xs uppercase tracking-[0.16em] text-charcoal hover:text-champagne inline-flex items-center gap-1.5"
          >
            {t.home.viewAll} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory">
          {(data?.trending ?? []).map((product) => (
            <div key={product.id} className="w-[72%] sm:w-[44%] lg:w-[24%] shrink-0 snap-start">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </section>

      {/* Section 08: Brand Story ("More Than Fashion. A Feeling.") */}
      <section className="bg-white border-y border-borderWarm">
        <div className="atelier-container py-16 lg:py-24 max-w-3xl text-center space-y-5">
          <p className="text-xs uppercase tracking-[0.24em] text-champagne font-semibold">
            {t.home.brandStoryEyebrow}
          </p>
          <h2 className="font-serif text-[30px] lg:text-[42px] text-charcoal">
            {t.home.brandStoryTitle}
          </h2>
          <p className="text-muted text-base leading-relaxed">{t.home.brandStoryDesc}</p>
          <div className="pt-2">
            <Link href="/about" className="btn-outline">
              {t.home.ourStory}
            </Link>
          </div>
        </div>
      </section>

      {/* Section 09: Best Sellers */}
      <section className="atelier-container section-space">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-champagne mb-1.5">
              {t.home.bestSellersEyebrow}
            </p>
            <h2 className="font-serif text-[28px] lg:text-[36px] text-charcoal">
              {t.home.bestSellersTitle}
            </h2>
          </div>
          <Link
            href="/best-sellers"
            className="text-xs uppercase tracking-[0.16em] text-charcoal hover:text-champagne inline-flex items-center gap-1.5"
          >
            {t.home.viewAll} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {(data?.bestSellers ?? []).slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Section 10: Promotional Banner (Admin-managed) */}
      <section className="atelier-container pb-16 lg:pb-[92px]">
        <div className="bg-deepCharcoal text-ivory rounded-[4px] grid md:grid-cols-12 overflow-hidden">
          <div className="md:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-5">
            <p className="text-xs uppercase tracking-[0.24em] text-champagne">
              Boutique Moments · Limited Edit
            </p>
            <h2 className="font-serif text-[28px] lg:text-[38px] text-white">
              {promoBanner?.title || t.home.promoDefaultTitle}
            </h2>
            <p className="text-sm text-ivory/75 max-w-md">
              {promoBanner?.subtitle ||
                'Private styling sessions, bespoke tailoring, and handwoven festive pieces curated for your wardrobe.'}
            </p>
            <div>
              <Link href={promoBanner?.ctaUrl || '/shop'} className="btn-gold">
                {promoBanner?.ctaLabel || t.home.promoDefaultCta}
              </Link>
            </div>
          </div>
          <div className="md:col-span-5 aspect-[4/3] md:aspect-auto">
            <img
              src={promoBanner?.imageUrl || 'http://localhost:4000/catalog/women-silk-saree.png'}
              alt={promoBanner?.title || 'Boutique Moments Promotion'}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section 11: Customer Testimonials ("Moments Shared" from genuine DB reviews) */}
      <section className="bg-beige/40 border-y border-borderWarm">
        <div className="atelier-container section-space">
          <div className="text-center max-w-xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.22em] text-champagne mb-2">
              {t.home.testimonialsEyebrow}
            </p>
            <h2 className="font-serif text-[28px] lg:text-[36px] text-charcoal">
              {t.home.testimonialsTitle}
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {(data?.testimonials ?? []).slice(0, 3).map((rev) => (
              <div key={rev.id} className="bg-white border border-borderWarm rounded-[4px] p-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-champagne text-sm tracking-widest">
                    {'★'.repeat(rev.rating)}
                  </span>
                  {rev.isVerifiedPurchase && (
                    <span className="text-[10px] uppercase tracking-wider text-emerald-800 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {t.home.verifiedPurchase}
                    </span>
                  )}
                </div>
                <p className="font-serif text-base text-charcoal leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>
                <div className="pt-2 border-t border-borderWarm text-xs text-muted flex justify-between">
                  <span>
                    {rev.user.firstName} {rev.user.lastName}
                  </span>
                  {rev.product && (
                    <Link
                      href={`/products/${rev.product.slug}`}
                      className="text-champagne hover:underline line-clamp-1 max-w-[160px]"
                    >
                      {rev.product.name}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 12: Newsletter ("A Little More Style in Your Inbox") */}
      <section id="newsletter" className="atelier-container section-space">
        <div className="bg-white border border-borderWarm rounded-[4px] p-8 sm:p-12 lg:p-16 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <p className="text-xs uppercase tracking-[0.22em] text-champagne font-semibold">
              {t.home.newsletterEyebrow}
            </p>
            <h2 className="font-serif text-[28px] lg:text-[36px] text-charcoal">
              {t.home.newsletterTitle}
            </h2>
            <p className="text-sm text-muted max-w-md">{t.home.newsletterDesc}</p>
          </div>

          <form onSubmit={handleNewsletter} className="lg:col-span-6 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 min-h-[44px] border border-borderWarm rounded-[3px] px-4 text-sm bg-ivory/40"
              />
              <button type="submit" disabled={submittingNews || !consent} className="btn-primary">
                {submittingNews ? '...' : t.home.subscribe}
              </button>
            </div>
            <label className="flex items-start gap-2 text-xs text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>{t.home.newsletterConsent}</span>
            </label>
            {newsletterMsg && <p className="text-xs text-champagne font-medium">{newsletterMsg}</p>}
          </form>
        </div>
      </section>
    </div>
  );
}
