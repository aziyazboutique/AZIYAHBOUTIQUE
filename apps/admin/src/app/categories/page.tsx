'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [description, setDescription] = useState('');

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createCategory({
        name,
        parentId: parentId || null,
        description: description || undefined,
      }),
    onSuccess: () => {
      setName('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteCategory(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-categories'] }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Taxonomy</p>
        <h1 className="font-serif text-3xl">Categories &amp; Subcategories</h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-4 space-y-4 h-fit">
          <h2 className="font-serif text-xl">Create Category</h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs uppercase text-muted mb-1">Name</label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs uppercase text-muted mb-1">
                Parent Category (Optional)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full border border-borderWarm px-3 py-2 text-sm bg-white"
              >
                <option value="">Main Category</option>
                {(categories ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs uppercase text-muted mb-1">Description</label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <Button type="submit" disabled={createMutation.isPending} className="w-full">
              {createMutation.isPending ? 'Adding...' : 'Add Category'}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-8 space-y-4">
          <h2 className="font-serif text-xl">Active Hierarchy</h2>
          <div className="space-y-4">
            {(categories ?? []).map((cat) => (
              <div key={cat.id} className="border border-borderWarm p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-lg">{cat.name}</h3>
                    <p className="text-xs text-muted">/{cat.slug}</p>
                  </div>
                  <Badge tone="gold">{cat.children?.length ?? 0} subcategories</Badge>
                </div>
                {cat.children && cat.children.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {cat.children.map((sub) => (
                      <div
                        key={sub.id}
                        className="inline-flex items-center gap-2 bg-ivory border border-borderWarm px-3 py-1.5 text-xs"
                      >
                        <span>{sub.name}</span>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(sub.id)}
                          className="text-muted hover:text-red-700"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
