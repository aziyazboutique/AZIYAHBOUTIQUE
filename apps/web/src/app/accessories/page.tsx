import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function AccessoriesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading Accessories...</div>}>
      <CatalogView
        title="Leather & Fine Accessories"
        subtitle="Vegetable-tanned Italian leather totes, reversible calfskin belts, and understated champagne gold accents."
        defaultCategory="accessories"
      />
    </Suspense>
  );
}
