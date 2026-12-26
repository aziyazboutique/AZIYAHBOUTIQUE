'use client';

import { formatCurrency, formatDate, OrderStatus } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, X } from 'lucide-react';
import { useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

export default function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});
  const [invoice, setInvoice] = useState<Awaited<ReturnType<typeof adminApi.getOrderInvoice>> | null>(
    null,
  );

  const { data: orders, isLoading } = useQuery({
    queryKey: ['admin-orders', statusFilter],
    queryFn: () => adminApi.getOrders(statusFilter || undefined),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, trackingNumber }: { id: string; status: string; trackingNumber?: string }) =>
      adminApi.updateOrderStatus(id, { status, trackingNumber }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const handleOpenInvoice = async (orderId: string) => {
    const data = await adminApi.getOrderInvoice(orderId);
    setInvoice(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-champagne">Fulfillment</p>
          <h1 className="font-serif text-3xl">Order Management</h1>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-borderWarm bg-white px-4 py-2 text-xs uppercase tracking-wider"
        >
          <option value="">All Statuses</option>
          {Object.values(OrderStatus).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <Card className="p-0 overflow-x-auto">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted">Loading orders...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-ivory border-b border-borderWarm uppercase tracking-wider text-muted">
              <tr>
                <th className="p-4">Order #</th>
                <th className="p-4">Patron</th>
                <th className="p-4">Items &amp; Total</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Shipping / Tracking</th>
                <th className="p-4">Status Update</th>
                <th className="p-4 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderWarm">
              {(orders ?? []).map((order) => (
                <tr key={order.id}>
                  <td className="p-4">
                    <p className="font-medium text-charcoal">{order.orderNumber}</p>
                    <p className="text-muted">{formatDate(order.createdAt)}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium">
                      {order.customer?.firstName} {order.customer?.lastName}
                    </p>
                    <p className="text-muted">{order.customer?.email}</p>
                  </td>
                  <td className="p-4">
                    <p className="font-medium">{formatCurrency(order.totalAmount)}</p>
                    <p className="text-muted">{order.items.length} item(s)</p>
                  </td>
                  <td className="p-4">
                    <Badge tone={order.paymentStatus === 'PAID' ? 'success' : 'warning'}>
                      {order.paymentMethod} · {order.paymentStatus}
                    </Badge>
                  </td>
                  <td className="p-4 space-y-1">
                    <Input
                      placeholder="Tracking AWB..."
                      value={trackingInputs[order.id] ?? order.shipment?.trackingNumber ?? ''}
                      onChange={(e) =>
                        setTrackingInputs({ ...trackingInputs, [order.id]: e.target.value })
                      }
                      className="text-xs py-1 px-2 w-36"
                    />
                  </td>
                  <td className="p-4">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateStatusMutation.mutate({
                          id: order.id,
                          status: e.target.value,
                          trackingNumber: trackingInputs[order.id],
                        })
                      }
                      className="border border-borderWarm bg-white px-2.5 py-1.5 text-xs"
                    >
                      {Object.values(OrderStatus).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    <Button
                      variant="outline"
                      onClick={() => handleOpenInvoice(order.id)}
                      className="px-2.5 py-1.5 gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" /> Invoice
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Invoice Modal */}
      {invoice && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="max-w-xl w-full p-8 space-y-5">
            <div className="flex justify-between items-start border-b border-borderWarm pb-4">
              <div className="flex items-center gap-3">
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 40 40"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <rect x="1.5" y="1.5" width="37" height="37" rx="2" stroke="#1C1C1C" strokeWidth="1.5" />
                  <text
                    x="50%"
                    y="55%"
                    dominantBaseline="middle"
                    textAnchor="middle"
                    fill="#1C1C1C"
                    fontFamily="Georgia, serif"
                    fontSize="16"
                    letterSpacing="1.5"
                  >
                    BM
                  </text>
                </svg>
                <div>
                  <p className="font-serif text-2xl text-charcoal">Aziyah Boutique</p>
                  <p className="text-xs uppercase tracking-widest text-muted">
                    Boutique Moments · {invoice.invoiceNumber}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setInvoice(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1">
              <p>
                <strong>Patron:</strong> {invoice.customer.firstName} {invoice.customer.lastName} ({invoice.customer.email})
              </p>
              <p>
                <strong>Issued:</strong> {formatDate(invoice.issuedAt)}
              </p>
            </div>
            <table className="w-full text-xs border-y border-borderWarm py-2">
              <thead>
                <tr className="text-muted text-left">
                  <th className="py-2">Piece</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-1.5">
                      {item.productName} ({item.variantLabel})
                    </td>
                    <td className="py-1.5">{item.quantity}</td>
                    <td className="py-1.5 text-right">{formatCurrency(item.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-right space-y-1 text-sm">
              <p className="text-muted">Tax (GST): {formatCurrency(invoice.order.taxAmount)}</p>
              <p className="font-serif text-xl">Total: {formatCurrency(invoice.order.totalAmount)}</p>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => window.print()}>
                Print Invoice
              </Button>
              <Button onClick={() => setInvoice(null)}>Close</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
