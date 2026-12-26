'use client';

import { formatCurrency, getLocalizedText, getMessages } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export function CartDrawer() {
  const { user, locale, currency, isCartDrawerOpen, setCartDrawerOpen } = useAppStore();
  const queryClient = useQueryClient();
  const t = getMessages(locale);

  const { data: cart } = useQuery({
    queryKey: ['cart', user?.id ?? 'guest'],
    queryFn: () => api.getCart(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      api.updateCartItem(itemId, quantity),
    onSuccess: (next) => queryClient.setQueryData(['cart', user?.id ?? 'guest'], next),
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: string) => api.removeCartItem(itemId),
    onSuccess: (next) => queryClient.setQueryData(['cart', user?.id ?? 'guest'], next),
  });

  if (!isCartDrawerOpen) return null;

  const subtotal = cart?.subtotal ?? 0;
  const freeThreshold = 5000;
  const remaining = Math.max(0, freeThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-ivory h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-borderWarm flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-champagne" />
            <h2 className="font-serif text-xl">
              {t.cart.title} ({cart?.itemCount ?? 0})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close bag"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-charcoal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-beige/60 text-xs text-charcoal border-b border-borderWarm">
          {remaining === 0 ? (
            <span>{t.cart.freeShippingUnlocked}</span>
          ) : (
            <span>
              <strong>{formatCurrency(remaining, currency)}</strong> {t.cart.freeShippingRemaining}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!cart || cart.items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <ShoppingBag className="w-10 h-10 mx-auto text-muted/50" />
              <p className="font-serif text-lg">{t.cart.empty}</p>
              <Link
                href="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-primary"
              >
                {t.cart.continueShopping}
              </Link>
            </div>
          ) : (
            cart.items.map((item) => {
              const image = item.variant.product.images[0]?.url;
              return (
                <div key={item.id} className="flex gap-4 bg-white p-3 rounded-[4px] border border-borderWarm">
                  <div className="w-20 h-24 bg-beige/50 shrink-0 overflow-hidden rounded-[2px]">
                    {image && (
                      <img
                        src={image}
                        alt={getLocalizedText(item.variant.product, 'name', locale)}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <Link
                        href={`/products/${item.variant.product.slug}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="font-serif text-sm text-charcoal hover:text-champagne line-clamp-1"
                      >
                        {getLocalizedText(item.variant.product, 'name', locale)}
                      </Link>
                      <p className="text-xs text-muted mt-0.5">
                        {item.variant.size} · {item.variant.color}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-borderWarm rounded-[3px]">
                        <button
                          type="button"
                          disabled={item.quantity <= 1 || updateMutation.isPending}
                          onClick={() =>
                            updateMutation.mutate({ itemId: item.id, quantity: item.quantity - 1 })
                          }
                          aria-label="Decrease quantity"
                          className="p-2 hover:bg-beige/40 disabled:opacity-40"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.variant.stock || updateMutation.isPending}
                          onClick={() =>
                            updateMutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })
                          }
                          aria-label="Increase quantity"
                          className="p-2 hover:bg-beige/40 disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium">
                          {formatCurrency(item.lineTotal, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeMutation.mutate(item.id)}
                          className="text-muted hover:text-red-700 p-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart && cart.items.length > 0 && (
          <div className="p-6 bg-white border-t border-borderWarm space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">{t.cart.subtotal}</span>
              <span className="font-serif text-lg font-medium">
                {formatCurrency(subtotal, currency)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-outline text-center"
              >
                {t.cart.viewBag}
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-primary text-center"
              >
                {t.cart.checkout}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
