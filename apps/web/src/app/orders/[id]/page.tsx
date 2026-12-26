'use client';

import { formatCurrency, formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Package, Truck } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

const TRACK_STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { user } = useAppStore();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', params.id],
    queryFn: () => api.getOrder(params.id),
    enabled: Boolean(user),
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.cancelOrder(params.id, 'Cancelled from My Orders'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['order', params.id] }),
  });

  if (isLoading) {
    return <div className="max-w-5xl mx-auto p-12 h-64 bg-beige/40 animate-pulse" />;
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl">Order Not Found</h1>
        <Link href="/orders" className="btn-outline">
          Back to Orders
        </Link>
      </div>
    );
  }

  const activeIdx = TRACK_STEPS.indexOf(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted hover:text-charcoal"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Orders
      </Link>

      <div className="bg-white border border-borderWarm p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-borderWarm pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-champagne">Order Confirmation</p>
            <h1 className="font-serif text-3xl mt-1">{order.orderNumber}</h1>
            <p className="text-xs text-muted mt-1">Placed {formatDate(order.createdAt)}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 bg-beige/60 border border-borderWarm text-xs uppercase tracking-wider font-medium">
              {order.status}
            </span>
            {(order.status === 'PENDING' || order.status === 'CONFIRMED') && (
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
                className="border border-red-300 text-red-700 px-3 py-1.5 text-xs uppercase tracking-wider hover:bg-red-50"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Tracking Milestone Stepper */}
        {order.status !== 'CANCELLED' && order.status !== 'REFUNDED' && (
          <div className="py-4">
            <div className="grid grid-cols-5 gap-2">
              {TRACK_STEPS.map((step, idx) => {
                const done = idx <= activeIdx;
                return (
                  <div key={step} className="text-center space-y-2">
                    <div
                      className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center border ${
                        done
                          ? 'bg-charcoal text-ivory border-charcoal'
                          : 'bg-ivory text-muted border-borderWarm'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4 text-champagne" /> : <Package className="w-3.5 h-3.5" />}
                    </div>
                    <p className={`text-[10px] uppercase tracking-wider ${done ? 'text-charcoal font-semibold' : 'text-muted'}`}>
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Items */}
        <div className="space-y-4">
          <h2 className="font-serif text-xl">Purchased Pieces</h2>
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 border-b border-borderWarm/60 pb-4">
              <div className="flex items-center gap-4">
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-16 h-20 object-cover border border-borderWarm"
                  />
                )}
                <div>
                  <p className="font-serif text-base">{item.productName}</p>
                  <p className="text-xs text-muted">
                    {item.variantLabel} · Qty {item.quantity} · SKU {item.sku}
                  </p>
                </div>
              </div>
              <span className="font-medium text-sm">{formatCurrency(item.totalPrice)}</span>
            </div>
          ))}
        </div>

        {/* Summary & Shipping */}
        <div className="grid md:grid-cols-2 gap-8 pt-2">
          <div className="bg-ivory p-5 border border-borderWarm space-y-2 text-xs">
            <h3 className="uppercase tracking-wider font-semibold text-charcoal flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-champagne" /> Shipping &amp; Payment
            </h3>
            <p className="text-charcoal font-medium">{order.shippingAddress.fullName}</p>
            <p className="text-muted">
              {order.shippingAddress.line1}, {order.shippingAddress.city},{' '}
              {order.shippingAddress.state} {order.shippingAddress.postalCode}
            </p>
            <p className="text-muted">
              Method: {order.paymentMethod} · Payment Status: {order.paymentStatus}
            </p>
            {order.shipment?.trackingNumber && (
              <p className="text-charcoal pt-1">
                Courier: {order.shipment.carrier} · Tracking: <strong>{order.shipment.trackingNumber}</strong>
              </p>
            )}
          </div>

          <div className="bg-ivory p-5 border border-borderWarm space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-green-800">
                <span>Discount ({order.couponCode})</span>
                <span>-{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted">Shipping</span>
              <span>{order.shippingFee === 0 ? 'Complimentary' : formatCurrency(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Tax (GST)</span>
              <span>{formatCurrency(order.taxAmount)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-borderWarm font-serif text-xl">
              <span>Total</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
