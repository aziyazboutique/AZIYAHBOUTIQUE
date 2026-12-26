'use client';

import { formatCurrency, formatDate } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card } from '@/components/ui/primitives';

export default function AdminCustomersPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: customers } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => adminApi.getCustomers(),
  });

  const { data: selectedCustomer } = useQuery({
    queryKey: ['admin-customer', selectedId],
    queryFn: () => adminApi.getCustomer(selectedId!),
    enabled: Boolean(selectedId),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { isActive?: boolean; segment?: string } }) =>
      adminApi.updateCustomer(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-customers'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Clientele</p>
        <h1 className="font-serif text-3xl">Customer Management</h1>
      </div>

      <Card className="p-0 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-ivory border-b border-borderWarm uppercase text-muted">
            <tr>
              <th className="p-4">Patron</th>
              <th className="p-4">Role</th>
              <th className="p-4">Segment</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Lifetime Spend</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borderWarm">
            {(customers ?? []).map((c) => (
              <tr key={c.id}>
                <td className="p-4">
                  <p className="font-medium text-sm">
                    {c.firstName} {c.lastName}
                  </p>
                  <p className="text-muted">
                    {c.email} {c.phone ? `· ${c.phone}` : ''}
                  </p>
                </td>
                <td className="p-4">
                  <Badge tone="neutral">{c.role}</Badge>
                </td>
                <td className="p-4">
                  <select
                    value={c.segment}
                    onChange={(e) =>
                      updateMutation.mutate({ id: c.id, payload: { segment: e.target.value } })
                    }
                    className="border border-borderWarm px-2 py-1 text-xs bg-white"
                  >
                    <option value="STANDARD">STANDARD</option>
                    <option value="VIP">VIP</option>
                    <option value="BRIDAL">BRIDAL</option>
                    <option value="INTERNAL">INTERNAL</option>
                  </select>
                </td>
                <td className="p-4">{c.orderCount}</td>
                <td className="p-4 font-medium">{formatCurrency(c.totalSpent)}</td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() =>
                      updateMutation.mutate({ id: c.id, payload: { isActive: !c.isActive } })
                    }
                  >
                    <Badge tone={c.isActive ? 'success' : 'danger'}>
                      {c.isActive ? 'Active' : 'Suspended'}
                    </Badge>
                  </button>
                </td>
                <td className="p-4 text-right">
                  <Button variant="outline" onClick={() => setSelectedId(c.id)} className="px-3 py-1">
                    Profile
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="max-w-2xl w-full max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-start border-b border-borderWarm pb-3">
              <div>
                <h2 className="font-serif text-2xl">
                  {selectedCustomer.firstName} {selectedCustomer.lastName}
                </h2>
                <p className="text-xs text-muted">{selectedCustomer.email}</p>
              </div>
              <button type="button" onClick={() => setSelectedId(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="font-serif text-lg">Order History ({selectedCustomer.orders.length})</h3>
              {selectedCustomer.orders.map((o) => (
                <div key={o.id} className="border border-borderWarm p-3 text-xs flex justify-between">
                  <div>
                    <p className="font-medium">{o.orderNumber}</p>
                    <p className="text-muted">
                      {formatDate(o.createdAt)} · {o.status}
                    </p>
                  </div>
                  <span className="font-medium">{formatCurrency(o.totalAmount)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
