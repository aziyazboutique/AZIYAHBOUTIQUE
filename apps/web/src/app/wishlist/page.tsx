'use client';

import { useQuery } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';
import { useAppStore } from '@/store/useAppStore';

export default function WishlistPage() {
  const { user } = useAppStore();

  const { data: wishlist, isLoading } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => api.getWishlist(),
    enabled: Boolean(user),
  });

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Heart className="w-10 h-10 mx-auto text-champagne" />
        <h1 className="font-serif text-3xl">Your Saved Pieces</h1>
        <p className="text-sm text-muted">Sign in to save garments to your private wishlist.</p>
        <Link href="/auth/login?redirect=/wishlist" className="btn-primary">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-borderWarm pb-6 mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-champagne">Curated Favorites</p>
        <h1 className="font-serif text-3xl sm:text-4xl mt-1">My Wishlist</h1>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-beige/40 animate-pulse" />
          ))}
        </div>
      ) : !wishlist || wishlist.length === 0 ? (
        <div className="bg-white border border-borderWarm p-16 text-center space-y-4">
          <p className="font-serif text-xl">No saved pieces yet</p>
          <Link href="/shop" className="btn-primary">
            Explore Collections
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((item) => (
            <ProductCard key={item.id} product={item.product} />
          ))}
        </div>
      )}
    </div>
  );
}
