'use client';

import {
  getDiscountPercent,
  getEffectivePrice,
  getLocalizedText,
  getMessages,
  ProductDto,
  translateCategoryName,
} from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { DiscountBadge, PriceDisplay } from './ui/DesignPrimitives';
import { useToast } from './ui/ToastProvider';

export function ProductCard({ product }: { product: ProductDto }) {
  const router = useRouter();
  const { user, locale, setQuickViewSlug, setCartDrawerOpen } = useAppStore();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = getMessages(locale);

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => api.getWishlist(),
    enabled: Boolean(user),
  });

  const isWishlisted = Boolean(wishlist?.some((w) => w.productId === product.id));

  const toggleWishlist = useMutation({
    mutationFn: async () => {
      if (!user) {
        router.push('/auth/login');
        return;
      }
      return isWishlisted ? api.removeWishlist(product.id) : api.addWishlist(product.id);
    },
    onSuccess: (next) => {
      if (next) {
        queryClient.setQueryData(['wishlist', user?.id], next);
        showToast(isWishlisted ? 'Removed from Wishlist' : 'Saved to Wishlist', 'info');
      }
    },
  });

  const firstAvailableVariant = product.variants.find((v) => v.stock > 0);
  const quickAddMutation = useMutation({
    mutationFn: () => api.addCartItem(firstAvailableVariant!.id, 1),
    onSuccess: (nextCart) => {
      queryClient.setQueryData(['cart', user?.id ?? 'guest'], nextCart);
      showToast(t.product.addedToast, 'success');
      setCartDrawerOpen(true);
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Unable to add item', 'error'),
  });

  const primaryImage = product.images[0]?.url;
  const effectivePrice = getEffectivePrice(product.basePrice, product.salePrice);
  const discountPct = getDiscountPercent(product.basePrice, product.salePrice);
  const localizedName = getLocalizedText(product, 'name', locale);
  const localizedCategory = translateCategoryName(
    product.category.slug,
    product.category.name,
    locale,
  );

  return (
    <article className="group luxury-card flex flex-col overflow-hidden">
      <div className="relative aspect-[3/4] bg-beige/40 overflow-hidden">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={localizedName}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted text-xs uppercase tracking-widest">
              Boutique Moments
            </div>
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.isNewArrival && (
            <span className="bg-ivory/95 text-charcoal text-[10px] tracking-[0.16em] uppercase px-2.5 py-1 rounded-[2px] border border-borderWarm">
              {t.product.newBadge}
            </span>
          )}
          <DiscountBadge percent={discountPct} />
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={() => toggleWishlist.mutate()}
          aria-label="Toggle wishlist"
          className="absolute top-3 right-3 w-11 h-11 rounded-full bg-white/90 backdrop-blur flex items-center justify-center text-charcoal hover:text-champagne transition-colors shadow-sm"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-champagne text-champagne' : ''}`} />
        </button>

        {/* Quick View & Quick Add Overlay */}
        <div className="absolute inset-x-3 bottom-3 flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={() => setQuickViewSlug(product.slug)}
            className="flex-1 min-h-[40px] bg-white/95 backdrop-blur border border-borderWarm rounded-[3px] text-[11px] uppercase tracking-wider text-charcoal hover:border-charcoal inline-flex items-center justify-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t.product.quickView}</span>
          </button>

          {firstAvailableVariant && (
            <button
              type="button"
              disabled={quickAddMutation.isPending}
              onClick={() => quickAddMutation.mutate()}
              className="flex-1 min-h-[40px] bg-charcoal text-ivory rounded-[3px] text-[11px] uppercase tracking-wider hover:bg-deepCharcoal inline-flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-champagne" />
              <span className="hidden md:inline">{t.product.addToBag}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-muted">
            {product.category.parent
              ? `${translateCategoryName(product.category.parent.slug, product.category.parent.name, locale)} · `
              : ''}
            {localizedCategory}
          </p>
          <Link
            href={`/products/${product.slug}`}
            className="mt-1 block font-serif text-base text-charcoal hover:text-champagne transition-colors line-clamp-1"
          >
            {localizedName}
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <PriceDisplay
            price={effectivePrice}
            compareAtPrice={discountPct > 0 ? product.basePrice : null}
            className="text-sm"
          />

          <div className="flex items-center gap-1" aria-label="Available shades">
            {product.variants.slice(0, 3).map((v) => (
              <span
                key={v.id}
                title={v.color}
                className="w-3 h-3 rounded-full border border-borderWarm"
                style={{ backgroundColor: v.colorHex || '#E9DFD2' }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
