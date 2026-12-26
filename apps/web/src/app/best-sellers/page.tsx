import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function BestSellersPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading Best Sellers...</div>}>
      <CatalogView
        title="Best Sellers"
        subtitle="Signature Aziyah Boutique icons loved season after season."
        defaultCollection="best-sellers"
      />
    </Suspense>
  );
}
