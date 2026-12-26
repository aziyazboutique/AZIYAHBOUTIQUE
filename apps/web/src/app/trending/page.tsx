import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function TrendingPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading Trending...</div>}>
      <CatalogView
        title="Trending Collection"
        subtitle="Most coveted seasonal favorites curated by our stylists and patrons."
        defaultCollection="trending"
      />
    </Suspense>
  );
}
