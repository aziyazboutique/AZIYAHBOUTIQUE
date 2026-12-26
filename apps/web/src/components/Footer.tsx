'use client';

import {
  BRAND,
  CurrencyCode,
  getMessages,
  Locale,
  SUPPORTED_LOCALES,
} from '@aziyah/shared';
import Link from 'next/link';
import { useAppStore } from '@/store/useAppStore';
import { BrandLogo } from './BrandLogo';

const CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP'];

export function Footer() {
  const { locale, setLocale, currency, setCurrency } = useAppStore();
  const t = getMessages(locale);

  return (
    <footer className="bg-deepCharcoal text-ivory">
      <div className="atelier-container py-16 grid grid-cols-2 md:grid-cols-5 gap-10 text-sm">
        <div className="col-span-2 md:col-span-1 space-y-4">
          <BrandLogo variant="stacked" tone="light" className="items-start" />
          <p className="text-xs italic text-champagne">{BRAND.tagline}</p>
          <p className="text-ivory/70 text-xs leading-relaxed">
            14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001.
          </p>
        </div>

        {/* Column 1: Discover */}
        <div className="space-y-2.5">
          <h4 className="text-xs tracking-[0.18em] uppercase text-champagne mb-3">
            {t.footer.discover}
          </h4>
          <Link href="/shop" className="block text-ivory/80 hover:text-white">{t.nav.shopAll}</Link>
          <Link href="/new-arrivals" className="block text-ivory/80 hover:text-white">{t.nav.newArrivals}</Link>
          <Link href="/men" className="block text-ivory/80 hover:text-white">{t.nav.men}</Link>
          <Link href="/women" className="block text-ivory/80 hover:text-white">{t.nav.women}</Link>
          <Link href="/unisex" className="block text-ivory/80 hover:text-white">{t.nav.unisex}</Link>
        </div>

        {/* Column 2: Customer Care */}
        <div className="space-y-2.5">
          <h4 className="text-xs tracking-[0.18em] uppercase text-champagne mb-3">
            {t.footer.customerCare}
          </h4>
          <Link href="/contact" className="block text-ivory/80 hover:text-white">{t.footer.contactUs}</Link>
          <Link href="/faq" className="block text-ivory/80 hover:text-white">{t.footer.faqs}</Link>
          <Link href="/shipping-returns" className="block text-ivory/80 hover:text-white">{t.footer.shipping}</Link>
          <Link href="/track-order" className="block text-ivory/80 hover:text-white">{t.footer.orderTracking}</Link>
          <Link href="/appointments" className="block text-ivory/80 hover:text-white">{t.nav.appointments}</Link>
        </div>

        {/* Column 3: About */}
        <div className="space-y-2.5">
          <h4 className="text-xs tracking-[0.18em] uppercase text-champagne mb-3">
            {t.footer.about}
          </h4>
          <Link href="/about" className="block text-ivory/80 hover:text-white">{t.home.ourStory}</Link>
          <Link href="/careers" className="block text-ivory/80 hover:text-white">{t.footer.careers}</Link>
          <Link href="/privacy-policy" className="block text-ivory/80 hover:text-white">{t.footer.privacyPolicy}</Link>
          <Link href="/terms" className="block text-ivory/80 hover:text-white">{t.footer.terms}</Link>
        </div>

        {/* Column 4: Connect */}
        <div className="space-y-2.5">
          <h4 className="text-xs tracking-[0.18em] uppercase text-champagne mb-3">
            {t.footer.connect}
          </h4>
          <a href="https://instagram.com" target="_blank" rel="noreferrer" className="block text-ivory/80 hover:text-white">
            Instagram
          </a>
          <a href="https://facebook.com" target="_blank" rel="noreferrer" className="block text-ivory/80 hover:text-white">
            Facebook
          </a>
          <a href="https://pinterest.com" target="_blank" rel="noreferrer" className="block text-ivory/80 hover:text-white">
            Pinterest
          </a>
          <a href="#newsletter" className="block text-champagne hover:underline">
            {t.home.subscribe}
          </a>
        </div>
      </div>

      {/* Bottom Bar: Copyright, Payments, Language & Currency Selectors */}
      <div className="border-t border-white/10">
        <div className="atelier-container py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-ivory/65">
          <p>© {new Date().getFullYear()} Aziyah Boutique · Boutique Moments. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-4">
            <span className="border border-white/15 px-2.5 py-1 rounded-[2px] text-[10px] uppercase tracking-wider">
              UPI · Cards · Razorpay · COD
            </span>

            <label className="inline-flex items-center gap-1.5">
              <span className="text-ivory/50 uppercase tracking-wider text-[10px]">{t.footer.language}</span>
              <select
                aria-label="Footer Language Selector"
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                className="bg-charcoal border border-white/20 rounded-[3px] px-2 py-1 text-xs text-ivory"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.label} ({loc.nativeLabel})
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5">
              <span className="text-ivory/50 uppercase tracking-wider text-[10px]">{t.footer.currency}</span>
              <select
                aria-label="Footer Currency Selector"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-charcoal border border-white/20 rounded-[3px] px-2 py-1 text-xs text-ivory"
              >
                {CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
    </footer>
  );
}
