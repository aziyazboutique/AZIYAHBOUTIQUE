'use client';

import { formatCurrency } from '@aziyah/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Plus, Trash2, Upload, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import { adminApi } from '@/lib/admin-api';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    shortDescription: '',
    description: '',
    basePrice: 5000,
    salePrice: '',
    categoryId: '',
    material: '',
    collectionTag: 'Boutique Moments',
    isNewArrival: true,
    isTrending: false,
    isBestSeller: false,
    isPublished: true,
    images: [] as Array<{ url: string; isPrimary?: boolean }>,
    variants: [{ sku: 'AZ-NEW-M', size: 'M', color: 'Ivory', colorHex: '#F8F5F0', stock: 10 }],
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => adminApi.getProducts(),
  });

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminApi.getCategories(),
  });

  const flatCategories = (categories ?? []).flatMap((c) => [
    { id: c.id, label: c.name },
    ...(c.children ?? []).map((sub) => ({ id: sub.id, label: `${c.name} → ${sub.name}` })),
  ]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        basePrice: Number(form.basePrice),
        salePrice: form.salePrice ? Number(form.salePrice) : null,
      };
      return editingId
        ? adminApi.updateProduct(editingId, payload)
        : adminApi.createProduct(payload);
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      adminApi.updateProduct(id, { isPublished }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteProduct(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
  });

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploaded: Array<{ url: string; isPrimary?: boolean }> = [];
      for (const file of Array.from(files)) {
        const res = await adminApi.uploadImage(file, 'products');
        uploaded.push({ url: res.url, isPrimary: form.images.length === 0 && uploaded.length === 0 });
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploaded] }));
    } finally {
      setUploading(false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      shortDescription: '',
      description: '',
      basePrice: 5000,
      salePrice: '',
      categoryId: flatCategories[0]?.id || '',
      material: '',
      collectionTag: 'Boutique Moments',
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isPublished: true,
      images: [],
      variants: [{ sku: `AZ-${Date.now().toString().slice(-4)}`, size: 'M', color: 'Warm Ivory', colorHex: '#F8F5F0', stock: 10 }],
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-champagne">Catalog</p>
          <h1 className="font-serif text-3xl text-charcoal">Product Management</h1>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Add New Piece
        </Button>
      </div>

      <Card className="p-0 overflow-x-auto">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted">Loading catalog...</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-ivory border-b border-borderWarm uppercase tracking-wider text-muted">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Variants &amp; Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderWarm">
              {(products ?? []).map((p) => {
                const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                return (
                  <tr key={p.id}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {p.images[0]?.url && (
                          <img
                            src={p.images[0].url}
                            alt={p.name}
                            className="w-10 h-12 object-cover border border-borderWarm"
                          />
                        )}
                        <div>
                          <p className="font-medium text-sm text-charcoal">{p.name}</p>
                          <p className="text-muted">{p.collectionTag}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">{p.category.name}</td>
                    <td className="p-4">
                      <div>
                        <span className="font-medium">
                          {formatCurrency(p.salePrice ?? p.basePrice)}
                        </span>
                        {p.salePrice && (
                          <span className="block text-muted line-through">
                            {formatCurrency(p.basePrice)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      {p.variants.length} variant(s) · <strong>{totalStock}</strong> units
                    </td>
                    <td className="p-4">
                      <Badge tone={p.isPublished ? 'success' : 'neutral'}>
                        {p.isPublished ? 'Published' : 'Hidden'}
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() =>
                          togglePublishMutation.mutate({ id: p.id, isPublished: !p.isPublished })
                        }
                        className="p-1.5 border border-borderWarm hover:border-charcoal"
                        title={p.isPublished ? 'Unpublish' : 'Publish'}
                      >
                        {p.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(p.id)}
                        className="p-1.5 border border-borderWarm text-red-700 hover:bg-red-50"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {/* Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-borderWarm pb-3">
              <h2 className="font-serif text-2xl">Create Luxury Piece</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase text-muted mb-1">Product Name</label>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-muted mb-1">Category</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="w-full border border-borderWarm px-3 py-2 text-sm bg-white"
                  >
                    {flatCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase text-muted mb-1">Base Price (INR)</label>
                  <Input
                    type="number"
                    required
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-muted mb-1">Sale Price (Optional)</label>
                  <Input
                    type="number"
                    value={form.salePrice}
                    onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-muted mb-1">Material</label>
                  <Input
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-muted mb-1">Collection Tag</label>
                  <Input
                    value={form.collectionTag}
                    onChange={(e) => setForm({ ...form, collectionTag: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase text-muted mb-1">Description</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-borderWarm px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isNewArrival}
                    onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                  />
                  New Arrival
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isTrending}
                    onChange={(e) => setForm({ ...form, isTrending: e.target.checked })}
                  />
                  Trending
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  />
                  Published
                </label>
              </div>

              {/* Image Upload */}
              <div className="space-y-2 border-t border-borderWarm pt-3">
                <label className="block text-xs uppercase text-muted">Product Images</label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-2 border border-borderWarm px-3 py-2 text-xs uppercase hover:border-charcoal">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Images'}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                  <span className="text-xs text-muted">{form.images.length} image(s) attached</span>
                </div>
                {form.images.length > 0 && (
                  <div className="flex gap-2">
                    {form.images.map((im, i) => (
                      <img key={i} src={im.url} alt="" className="w-12 h-16 object-cover border" />
                    ))}
                  </div>
                )}
              </div>

              {/* Variant */}
              <div className="space-y-2 border-t border-borderWarm pt-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs uppercase text-muted">Variants (Size / Color / Stock)</label>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setForm({
                        ...form,
                        variants: [
                          ...form.variants,
                          {
                            sku: `AZ-${Date.now().toString().slice(-4)}-${form.variants.length + 1}`,
                            size: 'L',
                            color: 'Charcoal',
                            colorHex: '#1C1C1C',
                            stock: 8,
                          },
                        ],
                      })
                    }
                  >
                    + Variant
                  </Button>
                </div>
                {form.variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2">
                    <Input
                      placeholder="SKU"
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].sku = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <Input
                      placeholder="Size"
                      value={v.size}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].size = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <Input
                      placeholder="Color"
                      value={v.color}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].color = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                    />
                    <Input
                      type="number"
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].stock = Number(e.target.value);
                        setForm({ ...form, variants: next });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? 'Saving...' : 'Save Product'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
