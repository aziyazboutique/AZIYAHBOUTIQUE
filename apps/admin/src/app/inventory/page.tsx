'use client';

import { formatDate, StockMovementType } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

export default function AdminInventoryPage() {
  const queryClient = useQueryClient();
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [type, setType] = useState<StockMovementType>(StockMovementType.RESTOCK);
  const [delta, setDelta] = useState(5);
  const [reason, setReason] = useState('');

  const { data: inventory } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: () => adminApi.getInventory(),
  });

  const { data: movements } = useQuery({
    queryKey: ['admin-stock-movements'],
    queryFn: () => adminApi.getStockMovements(),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      adminApi.adjustInventory({
        variantId: selectedVariantId || inventory?.[0]?.variantId || '',
        type,
        quantityDelta: Number(delta),
        reason: reason || undefined,
      }),
    onSuccess: () => {
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const handleAdjust = (e: FormEvent) => {
    e.preventDefault();
    adjustMutation.mutate();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Atelier Stock Control</p>
        <h1 className="font-serif text-3xl">Inventory Management</h1>
      </div>

      {/* Stock Adjustment Form */}
      <Card className="space-y-4">
        <h2 className="font-serif text-xl">Adjust Variant Stock</h2>
        <form onSubmit={handleAdjust} className="grid sm:grid-cols-5 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs uppercase text-muted mb-1">Variant (SKU)</label>
            <select
              value={selectedVariantId || inventory?.[0]?.variantId || ''}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="w-full border border-borderWarm px-3 py-2 text-xs bg-white"
            >
              {(inventory ?? []).map((row) => (
                <option key={row.variantId} value={row.variantId}>
                  {row.sku} — {row.productName} ({row.size}/{row.color}) [{row.quantity} in stock]
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase text-muted mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as StockMovementType)}
              className="w-full border border-borderWarm px-3 py-2 text-xs bg-white"
            >
              <option value={StockMovementType.RESTOCK}>Restock (+)</option>
              <option value={StockMovementType.MANUAL_ADJUSTMENT}>Manual (+/-)</option>
              <option value={StockMovementType.DAMAGED}>Damaged (-)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs uppercase text-muted mb-1">Delta Qty</label>
            <Input
              type="number"
              required
              value={delta}
              onChange={(e) => setDelta(Number(e.target.value))}
            />
          </div>
          <Button type="submit" disabled={adjustMutation.isPending}>
            {adjustMutation.isPending ? 'Updating...' : 'Apply Adjustment'}
          </Button>
          <div className="sm:col-span-5">
            <Input
              placeholder="Audit reason (e.g., Varanasi batch #4 received)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </form>
      </Card>

      {/* Inventory Table */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-0 overflow-x-auto">
          <div className="p-4 border-b border-borderWarm">
            <h2 className="font-serif text-xl">Current Variant Stock</h2>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="bg-ivory border-b border-borderWarm uppercase text-muted">
              <tr>
                <th className="p-3">SKU</th>
                <th className="p-3">Product</th>
                <th className="p-3">Variant</th>
                <th className="p-3">Stock</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderWarm">
              {(inventory ?? []).map((row) => (
                <tr key={row.id}>
                  <td className="p-3 font-mono">{row.sku}</td>
                  <td className="p-3 font-medium">{row.productName}</td>
                  <td className="p-3 text-muted">
                    {row.size} · {row.color}
                  </td>
                  <td className="p-3 font-semibold">{row.quantity}</td>
                  <td className="p-3">
                    {row.quantity === 0 ? (
                      <Badge tone="danger">Out of Stock</Badge>
                    ) : row.isLowStock ? (
                      <Badge tone="warning">Low Stock</Badge>
                    ) : (
                      <Badge tone="success">Healthy</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="lg:col-span-5 p-0 overflow-x-auto">
          <div className="p-4 border-b border-borderWarm">
            <h2 className="font-serif text-xl">Stock Movement History</h2>
          </div>
          <div className="divide-y divide-borderWarm max-h-[500px] overflow-y-auto">
            {(movements ?? []).map((m) => (
              <div key={m.id} className="p-3.5 text-xs space-y-1">
                <div className="flex justify-between font-medium">
                  <span>
                    {m.variant.product.name} ({m.variant.sku})
                  </span>
                  <span className={m.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                    {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </span>
                </div>
                <p className="text-muted">
                  {m.type} · {m.previousStock} → {m.newStock} · {formatDate(m.createdAt)}
                </p>
                {m.reason && <p className="text-charcoal/80">{m.reason}</p>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
