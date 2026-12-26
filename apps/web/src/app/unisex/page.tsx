import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function UnisexPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading Unisex...</div>}>
      <CatalogView
        title="Unisex Atelier Essentials"
        subtitle="Gender-fluid heavyweight cashmere-cotton hoodies and Supima jersey silhouettes crafted for effortless versatility."
        defaultCategory="unisex"
      />
    </Suspense>
  );
}
