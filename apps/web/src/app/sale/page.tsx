import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function SalePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading Archive Sale...</div>}>
      <CatalogView
        title="Archive & Seasonal Sale"
        subtitle="Limited-time privileges on select Boutique Moments garments and leather goods."
        defaultCollection="sale"
      />
    </Suspense>
  );
}
