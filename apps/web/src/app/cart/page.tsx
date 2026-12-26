'use client';

import { formatCurrency } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function CartPage() {
  const { user } = useAppStore();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useQuery({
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

  const subtotal = cart?.subtotal ?? 0;
  const estimatedShipping = subtotal >= 5000 || subtotal === 0 ? 0 : 250;
  const estimatedTax = Math.round(subtotal * 0.12);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-serif text-3xl sm:text-4xl text-charcoal mb-8">Shopping Bag</h1>

      {isLoading ? (
        <div className="h-64 bg-beige/40 animate-pulse" />
      ) : !cart || cart.items.length === 0 ? (
        <div className="bg-white border border-borderWarm p-16 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 mx-auto text-muted/40" />
          <h2 className="font-serif text-2xl">Your Shopping Bag is Empty</h2>
          <p className="text-sm text-muted">Discover seasonal pieces from Aziyah Boutique.</p>
          <Link href="/shop" className="btn-primary">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-4">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-borderWarm p-5 flex flex-col sm:flex-row gap-5"
              >
                <div className="w-24 h-32 bg-beige/40 shrink-0 overflow-hidden">
                  {item.variant.product.images[0]?.url && (
                    <img
                      src={item.variant.product.images[0].url}
                      alt={item.variant.product.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${item.variant.product.slug}`}
                        className="font-serif text-lg hover:text-champagne"
                      >
                        {item.variant.product.name}
                      </Link>
                      <p className="text-xs text-muted mt-1">
                        Size: {item.variant.size} · Color: {item.variant.color} · SKU: {item.variant.sku}
                      </p>
                    </div>
                    <span className="font-medium text-base">{formatCurrency(item.lineTotal)}</span>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <div className="inline-flex items-center border border-borderWarm">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          updateMutation.mutate({ itemId: item.id, quantity: item.quantity - 1 })
                        }
                        className="p-2 hover:bg-beige/40 disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-4 text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.variant.stock}
                        onClick={() =>
                          updateMutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })
                        }
                        className="p-2 hover:bg-beige/40 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeMutation.mutate(item.id)}
                      className="text-xs uppercase tracking-wider text-muted hover:text-red-700 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <div className="bg-white border border-borderWarm p-6 space-y-4">
              <h2 className="font-serif text-xl border-b border-borderWarm pb-3">Order Summary</h2>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Estimated Shipping</span>
                  <span>{estimatedShipping === 0 ? 'Complimentary' : formatCurrency(estimatedShipping)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Estimated GST (12%)</span>
                  <span>{formatCurrency(estimatedTax)}</span>
                </div>
              </div>
              <div className="border-t border-borderWarm pt-4 flex justify-between items-baseline">
                <span className="text-sm font-medium">Estimated Total</span>
                <span className="font-serif text-2xl">
                  {formatCurrency(subtotal + estimatedShipping + estimatedTax)}
                </span>
              </div>
              <Link href="/checkout" className="btn-primary w-full text-center">
                Proceed to Checkout
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
