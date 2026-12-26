'use client';

import {
  getDiscountPercent,
  getEffectivePrice,
  getLocalizedText,
  getMessages,
} from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { Button, DiscountBadge, Modal, PriceDisplay } from './ui/DesignPrimitives';
import { useToast } from './ui/ToastProvider';

export function QuickViewModal() {
  const { user, locale, quickViewSlug, setQuickViewSlug, setCartDrawerOpen } = useAppStore();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = getMessages(locale);

  const [selectedVariantId, setSelectedVariantId] = useState('');

  const { data: product, isLoading } = useQuery({
    queryKey: ['quick-view', quickViewSlug],
    queryFn: () => api.getProduct(quickViewSlug!),
    enabled: Boolean(quickViewSlug),
  });

  useEffect(() => {
    if (product && product.variants.length > 0) {
      const firstAvailable = product.variants.find((v) => v.stock > 0) || product.variants[0];
      setSelectedVariantId(firstAvailable.id);
    }
  }, [product]);

  const addMutation = useMutation({
    mutationFn: () => api.addCartItem(selectedVariantId, 1),
    onSuccess: (nextCart) => {
      queryClient.setQueryData(['cart', user?.id ?? 'guest'], nextCart);
      showToast(t.product.addedToast, 'success');
      setQuickViewSlug(null);
      setCartDrawerOpen(true);
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Unable to add item', 'error'),
  });

  if (!quickViewSlug) return null;

  const selectedVariant =
    product?.variants.find((v) => v.id === selectedVariantId) || product?.variants[0];
  const price = product
    ? getEffectivePrice(product.basePrice, product.salePrice, selectedVariant?.priceOverride)
    : 0;
  const discountPct = product ? getDiscountPercent(product.basePrice, product.salePrice) : 0;

  return (
    <Modal
      open={Boolean(quickViewSlug)}
      onClose={() => setQuickViewSlug(null)}
      title={t.product.quickView}
    >
      {isLoading || !product ? (
        <div className="h-72 bg-beige/40 animate-pulse rounded-[4px]" />
      ) : (
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="aspect-[3/4] bg-beige/40 rounded-[4px] overflow-hidden relative">
            {product.images[0]?.url && (
              <img
                src={product.images[0].url}
                alt={getLocalizedText(product, 'name', locale)}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute top-3 left-3">
              <DiscountBadge percent={discountPct} />
            </div>
          </div>

          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-champagne">
                {product.collectionTag || product.category.name}
              </p>
              <h3 className="font-serif text-2xl text-charcoal">
                {getLocalizedText(product, 'name', locale)}
              </h3>
              <PriceDisplay
                price={price}
                compareAtPrice={discountPct > 0 ? product.basePrice : null}
                className="text-lg"
              />
              <p className="text-xs text-muted leading-relaxed line-clamp-3">
                {getLocalizedText(product, 'shortDescription', locale) ||
                  getLocalizedText(product, 'description', locale)}
              </p>

              <div className="space-y-2 pt-2">
                <p className="text-xs uppercase tracking-wider font-medium text-charcoal">
                  {t.product.selectSizeColor}
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stock <= 0}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-3 py-1.5 min-h-[38px] text-xs border rounded-[3px] transition-colors ${
                        v.id === selectedVariant?.id
                          ? 'bg-charcoal text-ivory border-charcoal'
                          : 'border-borderWarm bg-white hover:border-champagne'
                      } disabled:opacity-40`}
                    >
                      {v.size} · {v.color}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Button
                className="w-full gap-2"
                loading={addMutation.isPending}
                disabled={!selectedVariant || selectedVariant.stock <= 0}
                onClick={() => addMutation.mutate()}
              >
                <ShoppingBag className="w-4 h-4" /> {t.product.addToBag}
              </Button>
              <Link
                href={`/products/${product.slug}`}
                onClick={() => setQuickViewSlug(null)}
                className="btn-outline w-full text-center"
              >
                View Full Details
              </Link>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
