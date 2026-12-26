'use client';

import { formatCurrency } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

export default function CheckoutPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAppStore();

  const { data: cart } = useQuery({
    queryKey: ['cart', user?.id ?? 'guest'],
    queryFn: () => api.getCart(),
  });

  const { data: profile } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.getMe(),
    enabled: Boolean(user),
  });

  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'COD'>('ONLINE');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(
    null,
  );
  const [couponError, setCouponError] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const [address, setAddress] = useState({
    fullName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  // Simulated Razorpay modal state
  const [pendingPayment, setPendingPayment] = useState<{
    orderId: string;
    orderNumber: string;
    providerOrderId: string;
    amountInPaise: number;
    suggestedPaymentId: string;
    suggestedSignature: string;
  } | null>(null);

  useEffect(() => {
    if (profile?.addresses?.[0] && !address.line1) {
      const def = profile.addresses[0];
      setAddress({
        fullName: def.fullName,
        phone: def.phone,
        line1: def.line1,
        line2: def.line2 || '',
        city: def.city,
        state: def.state,
        postalCode: def.postalCode,
        country: def.country || 'India',
      });
    }
  }, [profile, address.line1]);

  const subtotal = cart?.subtotal ?? 0;
  const discount = appliedCoupon?.discountAmount ?? 0;
  const taxable = Math.max(0, subtotal - discount);
  const shippingFee = taxable >= 5000 || taxable === 0 ? 0 : 250;
  const taxAmount = Math.round(taxable * 0.12);
  const totalAmount = taxable + shippingFee + taxAmount;

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const preview = await api.previewCoupon(couponInput.trim(), subtotal);
      setAppliedCoupon({ code: preview.code, discountAmount: preview.discountAmount });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon');
    }
  };

  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      const order = await api.createOrder({
        paymentMethod,
        shippingAddress: address,
        couponCode: appliedCoupon?.code,
        notes: notes || undefined,
      });

      if (paymentMethod === 'ONLINE') {
        const gwOrder = await api.createPaymentOrder(order.id);
        return { order, gwOrder };
      }
      return { order, gwOrder: null };
    },
    onSuccess: ({ order, gwOrder }) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      if (gwOrder && gwOrder.mockPaymentHint) {
        setPendingPayment({
          orderId: order.id,
          orderNumber: order.orderNumber,
          providerOrderId: gwOrder.providerOrderId,
          amountInPaise: gwOrder.amountInPaise,
          suggestedPaymentId: gwOrder.mockPaymentHint.suggestedPaymentId,
          suggestedSignature: gwOrder.mockPaymentHint.suggestedSignature,
        });
      } else {
        router.push(`/order-success?orderId=${order.id}&orderNumber=${order.orderNumber}`);
      }
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Failed to place order'),
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: () =>
      api.verifyPayment({
        orderId: pendingPayment!.orderId,
        providerOrderId: pendingPayment!.providerOrderId,
        providerPaymentId: pendingPayment!.suggestedPaymentId,
        providerSignature: pendingPayment!.suggestedSignature,
      }),
    onSuccess: (res) => {
      setPendingPayment(null);
      router.push(`/order-success?orderId=${res.orderId}&orderNumber=${res.orderNumber}`);
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Verification failed'),
  });

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Lock className="w-10 h-10 mx-auto text-champagne" />
        <h1 className="font-serif text-3xl">Sign In to Complete Checkout</h1>
        <p className="text-sm text-muted">
          Your bag items remain saved and merge automatically upon signing in.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <Link href="/auth/login?redirect=/checkout" className="btn-primary">
            Sign In
          </Link>
          <Link href="/auth/register?redirect=/checkout" className="btn-outline">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    placeOrderMutation.mutate();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="font-serif text-3xl sm:text-4xl mb-8">Atelier Checkout</h1>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-8">
          {/* Shipping Address */}
          <div className="bg-white border border-borderWarm p-6 space-y-4">
            <h2 className="font-serif text-xl border-b border-borderWarm pb-3">
              Delivery Address
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                  Phone Number
                </label>
                <input
                  required
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                  Address Line 1
                </label>
                <input
                  required
                  value={address.line1}
                  onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                  Apartment / Landmark (Optional)
                </label>
                <input
                  value={address.line2}
                  onChange={(e) => setAddress({ ...address, line2: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">City</label>
                <input
                  required
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">State</label>
                <input
                  required
                  value={address.state}
                  onChange={(e) => setAddress({ ...address, state: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                  Postal Code
                </label>
                <input
                  required
                  value={address.postalCode}
                  onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                  Country
                </label>
                <input
                  required
                  value={address.country}
                  onChange={(e) => setAddress({ ...address, country: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white border border-borderWarm p-6 space-y-4">
            <h2 className="font-serif text-xl border-b border-borderWarm pb-3">Payment Method</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('ONLINE')}
                className={`p-4 border text-left transition-all ${
                  paymentMethod === 'ONLINE'
                    ? 'border-charcoal bg-beige/40'
                    : 'border-borderWarm hover:border-champagne'
                }`}
              >
                <div className="flex items-center gap-2 font-medium text-sm">
                  <CreditCard className="w-4 h-4 text-champagne" />
                  Online Payment (Razorpay)
                </div>
                <p className="text-xs text-muted mt-1">
                  UPI, Cards, Netbanking · Server-verified HMAC signature
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`p-4 border text-left transition-all ${
                  paymentMethod === 'COD'
                    ? 'border-charcoal bg-beige/40'
                    : 'border-borderWarm hover:border-champagne'
                }`}
              >
                <div className="flex items-center gap-2 font-medium text-sm">
                  <Truck className="w-4 h-4 text-champagne" />
                  Cash on Delivery (COD)
                </div>
                <p className="text-xs text-muted mt-1">
                  Pay upon doorstep delivery across India
                </p>
              </button>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted mb-1">
                Boutique Gift / Tailoring Note (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gift ribbon note or delivery instructions..."
                className="w-full border border-borderWarm px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-borderWarm p-6 space-y-5 sticky top-24">
            <h2 className="font-serif text-xl border-b border-borderWarm pb-3">
              Order Summary ({cart?.itemCount ?? 0} pieces)
            </h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {(cart?.items ?? []).map((item) => (
                <div key={item.id} className="flex justify-between text-sm gap-3">
                  <div>
                    <p className="font-medium">{item.variant.product.name}</p>
                    <p className="text-xs text-muted">
                      {item.variant.size} · {item.variant.color} × {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0">{formatCurrency(item.lineTotal)}</span>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="pt-3 border-t border-borderWarm space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Privilege code (e.g. BOUTIQUE10)"
                  className="flex-1 border border-borderWarm px-3 py-2 text-sm uppercase"
                />
                <button type="button" onClick={handleApplyCoupon} className="btn-outline py-2 px-4">
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <p className="text-xs text-green-800 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Code {appliedCoupon.code} applied (-
                  {formatCurrency(appliedCoupon.discountAmount)})
                </p>
              )}
              {couponError && <p className="text-xs text-red-700">{couponError}</p>}
            </div>

            <div className="space-y-2 text-sm pt-3 border-t border-borderWarm">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-800">
                  <span>Privilege Discount</span>
                  <span>-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Shipping</span>
                <span>{shippingFee === 0 ? 'Complimentary' : formatCurrency(shippingFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">GST (12%)</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-borderWarm">
                <span className="font-medium">Total Payable</span>
                <span className="font-serif text-2xl">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            {error && <p className="text-xs text-red-700 bg-red-50 p-3 border border-red-200">{error}</p>}

            <button
              type="submit"
              disabled={!cart || cart.items.length === 0 || placeOrderMutation.isPending}
              className="btn-primary w-full"
            >
              {placeOrderMutation.isPending
                ? 'Processing...'
                : paymentMethod === 'ONLINE'
                  ? `Pay ${formatCurrency(totalAmount)}`
                  : `Place COD Order · ${formatCurrency(totalAmount)}`}
            </button>

            <p className="text-[11px] text-muted flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-champagne" /> Atomic inventory check &amp; encrypted checkout
            </p>
          </div>
        </div>
      </form>

      {/* Mock Razorpay Payment Verification Modal */}
      {pendingPayment && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white border border-borderWarm max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="border-b border-borderWarm pb-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-champagne">
                Razorpay Sandbox Adapter
              </p>
              <h3 className="font-serif text-2xl text-charcoal mt-1">
                Aziyah Boutique Checkout
              </h3>
            </div>
            <div className="bg-ivory p-4 border border-borderWarm text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted">Order Number</span>
                <span className="font-medium">{pendingPayment.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Gateway Ref</span>
                <span className="text-xs font-mono">{pendingPayment.providerOrderId}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-borderWarm">
                <span className="text-muted">Amount</span>
                <span className="font-serif text-lg font-semibold">
                  {formatCurrency(pendingPayment.amountInPaise / 100)}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted">
              Authorize this simulated online payment to test server-side HMAC-SHA256 verification and automatic order confirmation.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPendingPayment(null);
                  router.push(`/orders/${pendingPayment.orderId}`);
                }}
                className="btn-outline"
              >
                Pay Later
              </button>
              <button
                type="button"
                disabled={verifyPaymentMutation.isPending}
                onClick={() => verifyPaymentMutation.mutate()}
                className="btn-primary"
              >
                {verifyPaymentMutation.isPending ? 'Verifying...' : 'Authorize & Verify'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
