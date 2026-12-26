'use client';

import {
  getMessages,
  translateCategoryName,
} from '@aziyah/shared';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import { ProductCard } from './ProductCard';
import {
  Breadcrumbs,
  Button,
  EmptyState,
  SkeletonCard,
} from './ui/DesignPrimitives';

interface CatalogViewProps {
  title: string;
  subtitle: string;
  defaultCategory?: string;
  defaultCollection?: string;
}

export function CatalogView({
  title,
  subtitle,
  defaultCategory,
  defaultCollection,
}: CatalogViewProps) {
  const searchParams = useSearchParams();
  const locale = useAppStore((s) => s.locale);
  const t = getMessages(locale);
  const initialQuery = searchParams.get('q') || '';

  const [category, setCategory] = useState(defaultCategory || searchParams.get('category') || '');
  const [collection, setCollection] = useState(defaultCollection || '');
  const [search, setSearch] = useState(initialQuery);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.getCategories(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['products', { category, collection, search, size, color, sort, page }],
    queryFn: () =>
      api.getProducts({
        category: category || undefined,
        collection: collection || undefined,
        q: search || undefined,
        size: size || undefined,
        color: color || undefined,
        sort,
        page,
        limit: 12,
      }),
  });

  const activeCategoryObj = categories?.find((c) => c.slug === category);

  return (
    <div className="atelier-container py-12">
      <Breadcrumbs items={[{ label: t.nav.home, href: '/' }, { label: title }]} />

      <div className="border-b border-borderWarm pb-8 mb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-champagne mb-2">
          Aziyah Boutique · Boutique Moments
        </p>
        <h1 className="font-serif text-[34px] lg:text-[48px] text-charcoal leading-tight">
          {title}
        </h1>
        <p className="text-muted text-sm mt-2 max-w-2xl">{subtitle}</p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-borderWarm rounded-[4px] p-4 mb-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted mr-2">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filter:
            </span>
            {!defaultCategory && (
              <button
                type="button"
                onClick={() => {
                  setCategory('');
                  setCollection('');
                  setPage(1);
                }}
                className={`px-3 min-h-[38px] text-xs uppercase tracking-wider border rounded-[3px] ${
                  category === '' ? 'bg-charcoal text-ivory border-charcoal' : 'border-borderWarm'
                }`}
              >
                All
              </button>
            )}
            {(activeCategoryObj?.children && activeCategoryObj.children.length > 0
              ? activeCategoryObj.children
              : categories || []
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.slug);
                  setPage(1);
                }}
                className={`px-3 min-h-[38px] text-xs uppercase tracking-wider border rounded-[3px] transition-colors ${
                  category === cat.slug
                    ? 'bg-charcoal text-ivory border-charcoal'
                    : 'border-borderWarm hover:border-champagne'
                }`}
              >
                {translateCategoryName(cat.slug, cat.name, locale)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search pieces..."
              className="border border-borderWarm rounded-[3px] px-3 min-h-[38px] text-sm bg-ivory/40"
            />
            <select
              aria-label="Filter by size"
              value={size}
              onChange={(e) => {
                setSize(e.target.value);
                setPage(1);
              }}
              className="border border-borderWarm rounded-[3px] px-3 min-h-[38px] text-xs uppercase bg-white"
            >
              <option value="">All Sizes</option>
              <option value="S">S</option>
              <option value="M">M</option>
              <option value="L">L</option>
              <option value="38">38</option>
              <option value="40">40</option>
              <option value="Free Size">Free Size</option>
              <option value="One Size">One Size</option>
            </select>

            <select
              aria-label="Filter by color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setPage(1);
              }}
              className="border border-borderWarm rounded-[3px] px-3 min-h-[38px] text-xs uppercase bg-white"
            >
              <option value="">All Shades</option>
              <option value="Ivory">Warm Ivory</option>
              <option value="Champagne">Champagne Gold</option>
              <option value="Charcoal">Charcoal Black</option>
              <option value="Beige">Soft Beige</option>
              <option value="Cognac">Cognac Tan</option>
            </select>

            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="border border-borderWarm rounded-[3px] px-3 min-h-[38px] text-xs uppercase bg-white"
            >
              <option value="newest">Newest</option>
              <option value="popular">Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {data.items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-3">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs uppercase tracking-widest text-muted">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="secondary"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          title="No pieces matched your selection"
          description="Try clearing one of your filters or exploring all Boutique Moments arrivals."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setCategory(defaultCategory || '');
                setSize('');
                setColor('');
                setSearch('');
                setSort('newest');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      )}
    </div>
  );
}
