import Link from 'next/link';

const EDITS = [
  {
    title: 'Boutique Moments Festive',
    desc: 'Pure Katan Banarasi silks and luminous antique zari drapes.',
    href: '/women',
    image: 'http://localhost:4000/catalog/women-silk-saree.png',
  },
  {
    title: 'Groom & Architectural Tailoring',
    desc: 'Canvas-structured raw silk Bandhgalas and Belgian flax linen.',
    href: '/men',
    image: 'http://localhost:4000/catalog/men-tailored-ethnic.png',
  },
  {
    title: 'Atelier Unisex Essentials',
    desc: '460gsm organic cashmere-cotton hoodies and mercerized Supima.',
    href: '/unisex',
    image: 'http://localhost:4000/catalog/unisex-lounge-hoodie.png',
  },
  {
    title: 'Atelier Leather Goods',
    desc: 'Vegetable-tanned Italian grain totes with brushed champagne hardware.',
    href: '/accessories',
    image: 'http://localhost:4000/catalog/luxury-leather-tote.png',
  },
];

export default function CollectionsPage() {
  return (
    <div className="atelier-container py-14 space-y-10">
      <div className="border-b border-borderWarm pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-champagne">Curated Edits</p>
        <h1 className="font-serif text-[36px] lg:text-[48px] text-charcoal mt-1">Collections</h1>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {EDITS.map((edit) => (
          <Link
            key={edit.title}
            href={edit.href}
            className="group luxury-card overflow-hidden grid sm:grid-cols-2 hover:border-champagne"
          >
            <div className="aspect-[3/4] bg-beige/40 overflow-hidden">
              <img
                src={edit.image}
                alt={edit.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-8 flex flex-col justify-between">
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.2em] text-champagne">Collection</p>
                <h2 className="font-serif text-2xl text-charcoal">{edit.title}</h2>
                <p className="text-sm text-muted">{edit.desc}</p>
              </div>
              <span className="text-xs uppercase tracking-[0.16em] text-charcoal group-hover:text-champagne pt-4">
                Explore Edit →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
