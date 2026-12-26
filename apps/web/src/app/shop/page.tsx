import { Suspense } from 'react';
import { CatalogView } from '@/components/CatalogView';

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading collection...</div>}>
      <CatalogView
        title="Shop All Collections"
        subtitle="Explore the complete Aziyah Boutique wardrobe across Womenswear, Menswear, Unisex Essentials, and Atelier Accessories."
      />
    </Suspense>
  );
}
