import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://aziyahboutique.com';
  const routes = [
    '',
    '/shop',
    '/women',
    '/men',
    '/unisex',
    '/accessories',
    '/collections',
    '/new-arrivals',
    '/trending',
    '/best-sellers',
    '/sale',
    '/appointments',
    '/track-order',
    '/about',
    '/contact',
    '/faq',
    '/shipping-returns',
    '/careers',
    '/privacy-policy',
    '/terms',
  ];
  return routes.map((r) => ({
    url: `${base}${r}`,
    lastModified: new Date(),
    changeFrequency: r === '' ? 'daily' : 'weekly',
    priority: r === '' ? 1 : 0.8,
  }));
}
