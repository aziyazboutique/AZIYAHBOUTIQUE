'use client';

import { formatCurrency, formatDate } from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function OrdersPage() {
  const { user } = useAppStore();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['my-orders', user?.id],
    queryFn: () => api.getOrders(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Package className="w-10 h-10 mx-auto text-champagne" />
        <h1 className="font-serif text-3xl">My Orders</h1>
        <p className="text-sm text-muted">Sign in to view your Boutique Moments order history.</p>
        <Link href="/auth/login?redirect=/orders" className="btn-primary">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-end justify-between border-b border-borderWarm pb-6 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-champagne">Order Archive</p>
          <h1 className="font-serif text-3xl sm:text-4xl mt-1">My Orders</h1>
        </div>
        <Link href="/track-order" className="btn-outline py-2 px-4 text-xs">
          Track by Order ID
        </Link>
      </div>

      {isLoading ? (
        <div className="h-48 bg-beige/40 animate-pulse" />
      ) : !orders || orders.length === 0 ? (
        <div className="bg-white border border-borderWarm p-16 text-center space-y-4">
          <p className="font-serif text-xl">You have not placed an order yet</p>
          <Link href="/shop" className="btn-primary">
            Discover Collections
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="block bg-white border border-borderWarm p-6 hover:border-champagne transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-borderWarm pb-4 mb-4">
                <div>
                  <p className="font-serif text-lg text-charcoal">{order.orderNumber}</p>
                  <p className="text-xs text-muted">Placed on {formatDate(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs uppercase tracking-wider px-3 py-1 bg-beige/60 border border-borderWarm">
                    {order.status}
                  </span>
                  <span className="font-serif text-lg font-medium">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-muted">
                <span>{order.items.length} piece(s)</span>
                <span>Payment: {order.paymentMethod} ({order.paymentStatus})</span>
                {order.shipment?.trackingNumber && (
                  <span>Tracking: {order.shipment.trackingNumber}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
