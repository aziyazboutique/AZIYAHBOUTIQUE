import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function WomenPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading Womenswear...</div>}>
      <CatalogView
        title="Women's Collection"
        subtitle="Handwoven Banarasi silk sarees, fluid evening dresses, Chanderi kurtis, and sculpted contemporary staples."
        defaultCategory="women"
      />
    </Suspense>
  );
}
