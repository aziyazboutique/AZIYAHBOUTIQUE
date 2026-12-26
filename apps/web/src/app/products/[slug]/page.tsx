'use client';

import {
  formatDate,
  getDiscountPercent,
  getEffectivePrice,
  getLocalizedText,
  getMessages,
} from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Heart, ShoppingBag, Star } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ProductImageGallery } from '@/components/ProductImageGallery';
import {
  Breadcrumbs,
  Button,
  DiscountBadge,
  PriceDisplay,
} from '@/components/ui/DesignPrimitives';
import { useToast } from '@/components/ui/ToastProvider';
import { useAppStore } from '@/store/useAppStore';

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, locale, setCartDrawerOpen } = useAppStore();
  const { showToast } = useToast();
  const t = getMessages(locale);

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', params.slug],
    queryFn: () => api.getProduct(params.slug),
  });

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => api.getWishlist(),
    enabled: Boolean(user),
  });

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState('');

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (product && product.variants.length > 0 && !selectedVariantId) {
      const inStock = product.variants.find((v) => v.stock > 0) || product.variants[0];
      setSelectedVariantId(inStock.id);
    }
  }, [product, selectedVariantId]);

  const addToCart = useMutation({
    mutationFn: () => api.addCartItem(selectedVariantId, quantity),
    onSuccess: (nextCart) => {
      queryClient.setQueryData(['cart', user?.id ?? 'guest'], nextCart);
      setFeedback(t.product.addedToast);
      showToast(t.product.addedToast, 'success');
      setCartDrawerOpen(true);
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Unable to add item';
      setFeedback(msg);
      showToast(msg, 'error');
    },
  });

  const isWishlisted = Boolean(wishlist?.some((w) => w.productId === product?.id));
  const toggleWishlist = useMutation({
    mutationFn: async () => {
      if (!user) {
        router.push('/auth/login');
        return;
      }
      if (!product) return;
      return isWishlisted ? api.removeWishlist(product.id) : api.addWishlist(product.id);
    },
    onSuccess: (next) => {
      if (next) {
        queryClient.setQueryData(['wishlist', user?.id], next);
        showToast(isWishlisted ? 'Removed from Wishlist' : 'Saved to Wishlist', 'info');
      }
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      api.submitReview({
        productId: product!.id,
        rating,
        title: reviewTitle || undefined,
        comment: reviewComment,
      }),
    onSuccess: () => {
      setReviewTitle('');
      setReviewComment('');
      showToast('Thank you for sharing your review.', 'success');
      queryClient.invalidateQueries({ queryKey: ['product', params.slug] });
    },
  });

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/auth/login');
      return;
    }
    reviewMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="atelier-container py-16 grid lg:grid-cols-2 gap-12">
        <div className="aspect-[3/4] bg-beige/40 animate-pulse rounded-[4px]" />
        <div className="space-y-4">
          <div className="h-8 bg-beige/50 w-2/3 animate-pulse" />
          <div className="h-6 bg-beige/50 w-1/3 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl">Piece Not Found</h1>
        <p className="text-muted text-sm">This garment may have been moved from our archive.</p>
      </div>
    );
  }

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const effectivePrice = getEffectivePrice(
    product.basePrice,
    product.salePrice,
    selectedVariant?.priceOverride,
  );
  const discountPct = getDiscountPercent(product.basePrice, product.salePrice);
  const localizedName = getLocalizedText(product, 'name', locale);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images.map((i) => i.url),
    sku: selectedVariant?.sku,
    brand: { '@type': 'Brand', name: 'Aziyah Boutique — Boutique Moments' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: effectivePrice,
      availability:
        (selectedVariant?.stock ?? 0) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="atelier-container py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: t.nav.home, href: '/' },
          { label: t.nav.shopAll, href: '/shop' },
          { label: product.category.name, href: `/shop?category=${product.category.slug}` },
          { label: localizedName },
        ]}
      />

      <div className="grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7">
          <ProductImageGallery images={product.images} productName={localizedName} />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-champagne">
              {product.collectionTag || product.category.name}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl text-charcoal mt-1">{localizedName}</h1>

            <div className="flex items-center gap-3 mt-3">
              <div className="flex items-center gap-1 text-champagne">
                <Star className="w-4 h-4 fill-champagne" />
                <span className="text-sm font-medium text-charcoal">
                  {product.ratingAverage.toFixed(1)}
                </span>
              </div>
              <span className="text-xs text-muted">({product.reviewCount} reviews)</span>
            </div>
          </div>

          <div className="flex items-center gap-3 border-y border-borderWarm py-4">
            <PriceDisplay
              price={effectivePrice}
              compareAtPrice={discountPct > 0 ? product.basePrice : null}
              className="text-2xl font-serif"
            />
            <DiscountBadge percent={discountPct} />
          </div>

          <p className="text-sm text-muted leading-relaxed">
            {getLocalizedText(product, 'description', locale)}
          </p>

          {/* Variant Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider">
              <span className="font-medium">{t.product.selectSizeColor}</span>
              {selectedVariant && (
                <span
                  className={
                    selectedVariant.stock > 5
                      ? 'text-emerald-800'
                      : selectedVariant.stock > 0
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }
                >
                  {selectedVariant.stock > 0
                    ? `${selectedVariant.stock} ${t.product.inStock}`
                    : t.product.outOfStock}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.variants.map((v) => {
                const selected = v.id === selectedVariant?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={v.stock <= 0}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`p-3 min-h-[52px] border rounded-[3px] text-left transition-all ${
                      selected
                        ? 'border-charcoal bg-charcoal text-ivory'
                        : 'border-borderWarm bg-white hover:border-champagne'
                    } disabled:opacity-40`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{v.size}</span>
                      <span
                        className="w-3 h-3 rounded-full border border-white/40"
                        style={{ backgroundColor: v.colorHex || '#E9DFD2' }}
                      />
                    </div>
                    <p className={`text-[11px] mt-1 ${selected ? 'text-ivory/80' : 'text-muted'}`}>
                      {v.color}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Add Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex gap-3">
              <select
                aria-label="Quantity"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="border border-borderWarm rounded-[3px] bg-white px-4 min-h-[44px] text-sm"
              >
                {[1, 2, 3, 4, 5].map((q) => (
                  <option key={q} value={q} disabled={q > (selectedVariant?.stock ?? 1)}>
                    Qty {q}
                  </option>
                ))}
              </select>

              <Button
                loading={addToCart.isPending}
                disabled={!selectedVariant || selectedVariant.stock <= 0}
                onClick={() => addToCart.mutate()}
                className="flex-1 gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                {t.product.addToBag}
              </Button>

              <Button
                variant="icon"
                onClick={() => toggleWishlist.mutate()}
                aria-label="Save to wishlist"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-champagne text-champagne' : ''}`} />
              </Button>
            </div>

            {feedback && (
              <p className="text-xs text-charcoal flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-champagne" /> {feedback}
              </p>
            )}
          </div>

          {/* Details & Care */}
          <div className="bg-white border border-borderWarm rounded-[4px] p-5 space-y-3 text-xs">
            {product.material && (
              <div>
                <span className="uppercase tracking-wider text-muted block">
                  {t.product.composition}
                </span>
                <span className="text-charcoal font-medium">{product.material}</span>
              </div>
            )}
            {product.careInstructions && (
              <div>
                <span className="uppercase tracking-wider text-muted block">
                  {t.product.care}
                </span>
                <span className="text-charcoal">{product.careInstructions}</span>
              </div>
            )}
            {selectedVariant && (
              <div>
                <span className="uppercase tracking-wider text-muted block">
                  {t.product.sku}
                </span>
                <span className="text-charcoal">{selectedVariant.sku}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-20 pt-12 border-t border-borderWarm grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl text-charcoal">{t.product.reviews}</h2>
          {product.reviews.length === 0 ? (
            <p className="text-sm text-muted">Be the first patron to share your impressions.</p>
          ) : (
            <div className="space-y-4">
              {product.reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-borderWarm rounded-[4px] p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-champagne text-xs">{'★'.repeat(rev.rating)}</span>
                    <span className="text-xs text-muted">{formatDate(rev.createdAt, locale)}</span>
                  </div>
                  {rev.title && <h3 className="font-serif text-base">{rev.title}</h3>}
                  <p className="text-sm text-muted">{rev.comment}</p>
                  <p className="text-xs text-charcoal/80">
                    {rev.user.firstName} {rev.user.lastName}
                    {rev.isVerifiedPurchase && (
                      <span className="ml-2 text-champagne">· {t.home.verifiedPurchase}</span>
                    )}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="bg-white border border-borderWarm rounded-[4px] p-6 space-y-4">
            <h3 className="font-serif text-xl">Share Your Review</h3>
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">Rating</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full border border-borderWarm rounded-[3px] px-3 py-2 text-sm"
              >
                <option value={5}>5 — Exceptional</option>
                <option value={4}>4 — Very Refined</option>
                <option value={3}>3 — Satisfactory</option>
                <option value={2}>2 — Fair</option>
                <option value={1}>1 — Needs Improvement</option>
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">Headline</label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="e.g., Impeccable drape and finish"
                className="w-full border border-borderWarm rounded-[3px] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">Review</label>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Describe fit, texture, and occasion..."
                className="w-full border border-borderWarm rounded-[3px] px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" loading={reviewMutation.isPending} className="w-full">
              Post Review
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
