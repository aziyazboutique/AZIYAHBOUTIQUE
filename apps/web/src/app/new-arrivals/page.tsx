import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function NewArrivalsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading New Arrivals...</div>}>
      <CatalogView
        title="New Arrivals"
        subtitle="Fresh from the Boutique Moments atelier—our newest silhouettes and handloom editions."
        defaultCollection="new-arrivals"
      />
    </Suspense>
  );
}
