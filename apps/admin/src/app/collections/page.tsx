'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/admin-api';
import { Badge, Card } from '@/components/ui/primitives';

export default function AdminCollectionsPage() {
  const queryClient = useQueryClient();
  const { data: products, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminApi.getProducts(),
  });

  const toggleFlag = useMutation({
    mutationFn: ({
      id,
      field,
      value,
    }: {
      id: string;
      field: 'isNewArrival' | 'isTrending' | 'isBestSeller' | 'isFeatured';
      value: boolean;
    }) => adminApi.updateProduct(id, { [field]: value }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Merchandising</p>
        <h1 className="font-serif text-3xl">Curated Collections</h1>
      </div>

      <Card className="p-0 overflow-x-auto">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted">Loading collections...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-ivory border-b border-borderWarm uppercase text-muted">
              <tr>
                <th className="p-4">Piece</th>
                <th className="p-4">Edit / Collection Tag</th>
                <th className="p-4">New Arrival</th>
                <th className="p-4">Trending</th>
                <th className="p-4">Best Seller</th>
                <th className="p-4">Featured</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderWarm">
              {(products ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="p-4 font-medium text-sm">{p.name}</td>
                  <td className="p-4">
                    <Badge tone="gold">{p.collectionTag || 'Boutique Moments'}</Badge>
                  </td>
                  {(['isNewArrival', 'isTrending', 'isBestSeller', 'isFeatured'] as const).map(
                    (flag) => (
                      <td key={flag} className="p-4">
                        <input
                          type="checkbox"
                          checked={p[flag]}
                          onChange={(e) =>
                            toggleFlag.mutate({ id: p.id, field: flag, value: e.target.checked })
                          }
                        />
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
