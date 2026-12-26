'use client';

import { RoleName } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/admin-api';
import { Badge, Card } from '@/components/ui/primitives';

export default function AdminStaffPage() {
  const queryClient = useQueryClient();
  const { data: users } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => adminApi.getCustomers(),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      adminApi.updateCustomer(id, { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-customers'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Access Control</p>
        <h1 className="font-serif text-3xl">Staff &amp; Role Permissions</h1>
      </div>

      <Card className="p-0 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-ivory border-b border-borderWarm uppercase text-muted">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Current Role</th>
              <th className="p-4">Assign Role</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borderWarm">
            {(users ?? []).map((u) => (
              <tr key={u.id}>
                <td className="p-4 font-medium text-sm">
                  {u.firstName} {u.lastName}
                </td>
                <td className="p-4 text-muted">{u.email}</td>
                <td className="p-4">
                  <Badge tone={u.role === 'ADMIN' ? 'gold' : 'neutral'}>{u.role}</Badge>
                </td>
                <td className="p-4">
                  <select
                    value={u.role}
                    onChange={(e) => roleMutation.mutate({ id: u.id, role: e.target.value })}
                    className="border border-borderWarm px-2.5 py-1.5 bg-white text-xs"
                  >
                    {Object.values(RoleName).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-4">
                  <Badge tone={u.isActive ? 'success' : 'danger'}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
