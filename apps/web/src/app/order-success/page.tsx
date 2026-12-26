'use client';

import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const orderNumber = searchParams.get('orderNumber');

  return (
    <div className="max-w-xl mx-auto px-4 py-20">
      <div className="bg-white border border-borderWarm rounded-[4px] p-10 text-center space-y-5">
        <CheckCircle2 className="w-12 h-12 text-champagne mx-auto" />
        <p className="text-xs uppercase tracking-[0.24em] text-champagne font-semibold">
          Boutique Moments Confirmation
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">
          Thank You for Your Order
        </h1>
        {orderNumber && (
          <p className="text-sm font-medium text-charcoal">
            Order Reference: <span className="font-mono">{orderNumber}</span>
          </p>
        )}
        <p className="text-sm text-muted leading-relaxed">
          Your pieces are being inspected and prepared in our signature warm ivory muslin packaging.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          {orderId && (
            <Link href={`/orders/${orderId}`} className="btn-primary flex-1 text-center">
              View Order &amp; Tracking
            </Link>
          )}
          <Link href="/shop" className="btn-outline flex-1 text-center">
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading...</div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
