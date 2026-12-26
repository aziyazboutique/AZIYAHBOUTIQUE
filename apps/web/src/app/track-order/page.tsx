'use client';

import { formatCurrency, formatDate } from '@aziyah/shared';
import { PackageSearch } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('AZB-2026-1001');
  const [result, setResult] = useState<Awaited<ReturnType<typeof api.trackOrder>> | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.trackOrder(orderNumber);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="text-center space-y-2">
        <PackageSearch className="w-10 h-10 mx-auto text-champagne" />
        <p className="text-xs uppercase tracking-[0.22em] text-champagne">Concierge Dispatch</p>
        <h1 className="font-serif text-3xl sm:text-4xl">Track Your Order</h1>
        <p className="text-sm text-muted">
          Enter your Aziyah Boutique order reference (e.g. AZB-2026-1001).
        </p>
      </div>

      <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3">
        <input
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
          placeholder="AZB-2026-1001"
          className="flex-1 bg-white border border-borderWarm px-4 py-3 text-sm uppercase tracking-wider"
        />
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Searching...' : 'Track Order'}
        </button>
      </form>

      {error && <p className="text-sm text-red-700 bg-red-50 p-4 border border-red-200">{error}</p>}

      {result && (
        <div className="bg-white border border-borderWarm p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-borderWarm pb-4">
            <div>
              <h2 className="font-serif text-2xl">{result.orderNumber}</h2>
              <p className="text-xs text-muted">Ordered {formatDate(result.createdAt)}</p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-beige/60 border border-borderWarm text-xs uppercase tracking-wider font-semibold">
                {result.status}
              </span>
              <p className="text-sm font-medium mt-1">{formatCurrency(result.totalAmount)}</p>
            </div>
          </div>

          {result.shipment && (
            <div className="bg-ivory p-4 border border-borderWarm text-xs space-y-1">
              <p>
                <strong>Shipment Status:</strong> {result.shipment.status}
              </p>
              <p>
                <strong>Courier:</strong> {result.shipment.carrier || 'BlueDart Luxury Express'}
              </p>
              {result.shipment.trackingNumber && (
                <p>
                  <strong>AWB / Tracking ID:</strong> {result.shipment.trackingNumber}
                </p>
              )}
              {result.shipment.estimatedDelivery && (
                <p>
                  <strong>Estimated Delivery:</strong> {formatDate(result.shipment.estimatedDelivery)}
                </p>
              )}
            </div>
          )}

          <div className="space-y-3">
            {result.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <span>
                  {item.productName} ({item.variantLabel})
                </span>
                <span className="text-muted">× {item.quantity}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
