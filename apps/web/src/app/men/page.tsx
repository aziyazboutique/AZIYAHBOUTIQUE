import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function MenPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading Menswear...</div>}>
      <CatalogView
        title="Men's Collection"
        subtitle="Architectural Bandhgala tailoring, crisp Belgian linen shirting, and pleated fine-wool trousers."
        defaultCategory="men"
      />
    </Suspense>
  );
}
