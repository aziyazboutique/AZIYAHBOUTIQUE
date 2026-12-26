'use client';

import {
  getLocalizedText,
  getMessages,
  Locale,
  SUPPORTED_LOCALES,
} from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  Globe,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    locale,
    setLocale,
    announcementDismissed,
    dismissAnnouncement,
    setCartDrawerOpen,
  } = useAppStore();
  const t = getMessages(locale);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [scrolled, setScrolled] = useState(false);

  const isHome = pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { data: homeData } = useQuery({
    queryKey: ['storefront-home'],
    queryFn: () => api.getHome(),
  });

  const { data: cart } = useQuery({
    queryKey: ['cart', user?.id ?? 'guest'],
    queryFn: () => api.getCart(),
  });

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => api.getWishlist(),
    enabled: Boolean(user),
  });

  const { data: suggestions } = useQuery({
    queryKey: ['search-suggestions', searchTerm],
    queryFn: () => api.searchSuggestions(searchTerm.trim()),
    enabled: searchOpen && searchTerm.trim().length >= 2,
  });

  const announcementSetting = homeData?.settings?.announcement_bar as
    | { enabled?: boolean; linkUrl?: string; text?: Record<string, string> }
    | undefined;

  const announcementEnabled = announcementSetting?.enabled ?? true;
  const announcementText =
    announcementSetting?.text?.[locale] ||
    announcementSetting?.text?.en ||
    t.announcement.defaultText;

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/new-arrivals', label: t.nav.newArrivals },
    { href: '/men', label: t.nav.men },
    { href: '/women', label: t.nav.women },
    { href: '/unisex', label: t.nav.unisex },
    { href: '/accessories', label: t.nav.accessories },
  ];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    router.push(`/shop?q=${encodeURIComponent(searchTerm.trim())}`);
  };

  const headerSurface =
    isHome && !scrolled && !megaMenuOpen && !searchOpen
      ? 'bg-ivory/80 backdrop-blur-md'
      : 'bg-ivory/98 backdrop-blur border-b border-borderWarm shadow-[0_1px_0_#E5E0D9]';

  return (
    <header className={`sticky top-0 z-40 transition-colors duration-300 ${headerSurface}`}>
      {/* Section 01: Announcement Bar */}
      {announcementEnabled && !announcementDismissed && (
        <div className="bg-deepCharcoal text-ivory text-[11px] sm:text-xs tracking-[0.14em] uppercase py-2 px-4 relative">
          <div className="atelier-container flex items-center justify-center gap-3 pr-8">
            <Link
              href={announcementSetting?.linkUrl || '/new-arrivals'}
              className="hover:text-champagne transition-colors text-center"
            >
              {announcementText}
            </Link>
          </div>
          <button
            type="button"
            onClick={dismissAnnouncement}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-ivory/70 hover:text-ivory"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Section 02: Main Navigation */}
      <div className="atelier-container relative">
        <div className="flex items-center justify-between py-3.5 gap-4">
          {/* Mobile menu trigger */}
          <button
            type="button"
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-charcoal"
            aria-label="Toggle Menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Left: BM Horizontal Logo */}
          <Link href="/" aria-label="Aziyah Boutique — Boutique Moments Home">
            <BrandLogo variant="horizontal" tone="dark" />
          </Link>

          {/* Center: Navigation Links + Mega Menu trigger */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-xs tracking-[0.12em] uppercase transition-colors whitespace-nowrap ${
                  pathname === link.href
                    ? 'text-champagne font-semibold'
                    : 'text-charcoal/85 hover:text-champagne'
                }`}
              >
                {link.label}
              </Link>
            ))}

            <div
              className="relative"
              onMouseEnter={() => setMegaMenuOpen(true)}
              onMouseLeave={() => setMegaMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMegaMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-xs tracking-[0.12em] uppercase text-charcoal/85 hover:text-champagne whitespace-nowrap py-2"
              >
                {t.nav.collections} <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </nav>

          {/* Right: Language, Search, Account, Wishlist, Bag */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Language Switcher */}
            <div className="hidden md:flex items-center gap-1 border border-borderWarm bg-white/80 rounded-[3px] px-2 py-1 mr-1">
              <Globe className="w-3.5 h-3.5 text-champagne" />
              <select
                aria-label="Select Language"
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                className="bg-transparent text-[11px] font-medium text-charcoal focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-charcoal hover:text-champagne transition-colors"
              aria-label="Open Search"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href={user ? '/account' : '/auth/login'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-charcoal hover:text-champagne transition-colors gap-1.5"
              aria-label="Account"
            >
              <User className="w-5 h-5" />
              {user && (
                <span className="hidden xl:inline text-xs font-medium tracking-wide">
                  {user.firstName}
                </span>
              )}
            </Link>

            <Link
              href="/wishlist"
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-charcoal hover:text-champagne transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlist && wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-champagne text-charcoal text-[10px] font-semibold flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-charcoal hover:text-champagne transition-colors"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="w-5 h-5" />
              {cart && cart.itemCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-charcoal text-ivory text-[10px] font-semibold flex items-center justify-center">
                  {cart.itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu */}
        {megaMenuOpen && (
          <div
            onMouseEnter={() => setMegaMenuOpen(true)}
            onMouseLeave={() => setMegaMenuOpen(false)}
            className="hidden lg:grid grid-cols-4 gap-8 bg-white border border-borderWarm rounded-[4px] p-8 shadow-xl absolute left-16 right-16 top-full z-50"
          >
            <div className="space-y-2.5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-champagne font-semibold">
                Curated Edits
              </p>
              <Link href="/collections" onClick={() => setMegaMenuOpen(false)} className="block text-sm hover:text-champagne">
                All Collections
              </Link>
              <Link href="/new-arrivals" onClick={() => setMegaMenuOpen(false)} className="block text-sm hover:text-champagne">
                {t.nav.newArrivals}
              </Link>
              <Link href="/trending" onClick={() => setMegaMenuOpen(false)} className="block text-sm hover:text-champagne">
                {t.nav.trending}
              </Link>
              <Link href="/best-sellers" onClick={() => setMegaMenuOpen(false)} className="block text-sm hover:text-champagne">
                {t.nav.bestSellers}
              </Link>
              <Link href="/sale" onClick={() => setMegaMenuOpen(false)} className="block text-sm hover:text-champagne">
                {t.nav.sale}
              </Link>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-champagne font-semibold">
                {t.nav.women}
              </p>
              <Link href="/women" onClick={() => setMegaMenuOpen(false)} className="block text-sm hover:text-champagne">Shop Women</Link>
              <Link href="/shop?category=women-sarees" onClick={() => setMegaMenuOpen(false)} className="block text-sm text-muted hover:text-charcoal">Banarasi Sarees</Link>
              <Link href="/shop?category=women-dresses" onClick={() => setMegaMenuOpen(false)} className="block text-sm text-muted hover:text-charcoal">Evening Dresses</Link>
              <Link href="/shop?category=women-kurtis" onClick={() => setMegaMenuOpen(false)} className="block text-sm text-muted hover:text-charcoal">Chanderi Kurtis</Link>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-champagne font-semibold">
                {t.nav.men} &amp; {t.nav.unisex}
              </p>
              <Link href="/men" onClick={() => setMegaMenuOpen(false)} className="block text-sm hover:text-champagne">Shop Men</Link>
              <Link href="/shop?category=men-ethnic-wear" onClick={() => setMegaMenuOpen(false)} className="block text-sm text-muted hover:text-charcoal">Raw Silk Bandhgalas</Link>
              <Link href="/shop?category=men-shirts" onClick={() => setMegaMenuOpen(false)} className="block text-sm text-muted hover:text-charcoal">Belgian Linen Shirts</Link>
              <Link href="/unisex" onClick={() => setMegaMenuOpen(false)} className="block text-sm text-muted hover:text-charcoal">Cashmere &amp; Supima Essentials</Link>
            </div>

            <div className="bg-ivory border border-borderWarm p-5 flex flex-col justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-champagne">Private Atelier</p>
                <p className="font-serif text-lg text-charcoal mt-1">Bespoke Styling &amp; Bridal</p>
                <p className="text-xs text-muted mt-1">
                  Reserve a personalized consultation in Mumbai or virtually.
                </p>
              </div>
              <Link
                href="/appointments"
                onClick={() => setMegaMenuOpen(false)}
                className="btn-primary mt-4 text-center"
              >
                {t.nav.appointments}
              </Link>
            </div>
          </div>
        )}

        {/* Search Overlay + Live Suggestions */}
        {searchOpen && (
          <div className="pb-5 pt-2 border-t border-borderWarm space-y-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="flex-1 bg-white border border-borderWarm rounded-[3px] px-4 py-2.5 text-sm focus:outline-none focus:border-champagne"
                autoFocus
              />
              <button type="submit" className="btn-primary">
                Search
              </button>
            </form>

            {suggestions && suggestions.items.length > 0 && (
              <div className="bg-white border border-borderWarm rounded-[4px] divide-y divide-borderWarm">
                {suggestions.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 p-3 hover:bg-ivory transition-colors text-sm"
                  >
                    {item.images[0]?.url && (
                      <img
                        src={item.images[0].url}
                        alt={getLocalizedText(item, 'name', locale)}
                        className="w-10 h-12 object-cover rounded-[2px]"
                      />
                    )}
                    <div>
                      <p className="font-serif text-charcoal">
                        {getLocalizedText(item, 'name', locale)}
                      </p>
                      <p className="text-xs text-muted">{item.category.name}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-borderWarm px-6 py-5 space-y-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm tracking-[0.12em] uppercase text-charcoal hover:text-champagne"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/collections"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm tracking-[0.12em] uppercase text-charcoal hover:text-champagne"
          >
            {t.nav.collections}
          </Link>
          <Link
            href="/appointments"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm tracking-[0.12em] uppercase text-champagne font-medium"
          >
            {t.nav.appointments}
          </Link>

          <div className="pt-3 border-t border-borderWarm flex items-center justify-between">
            <span className="text-xs uppercase text-muted">{t.footer.language}</span>
            <div className="flex gap-2">
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => setLocale(loc.code)}
                  className={`px-2.5 py-1 text-xs rounded-[3px] border ${
                    locale === loc.code
                      ? 'bg-charcoal text-ivory border-charcoal'
                      : 'border-borderWarm text-charcoal'
                  }`}
                >
                  {loc.nativeLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
