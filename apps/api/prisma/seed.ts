import {
  BookingStatus,
  BookingType,
  CouponType,
  NotificationType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  RoleName,
  ShipmentStatus,
  StockMovementType,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';

function loadRootEnv() {
  if (process.env.DATABASE_URL) return;
  for (const candidate of [
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../../../.env'),
    path.resolve(__dirname, '../.env'),
  ]) {
    if (!fs.existsSync(candidate)) continue;
    const content = fs.readFileSync(candidate, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
    break;
  }
}

loadRootEnv();

const prisma = new PrismaClient();

const API_PUBLIC_URL = process.env.API_PUBLIC_URL || 'http://localhost:4000';
const img = (file: string) => `${API_PUBLIC_URL}/catalog/${file}`;

async function main() {
  console.log('Seeding Aziyah Boutique — Boutique Moments database...');

  // 1. Roles
  const roleDefs: Array<{ name: RoleName; description: string; permissions: string[] }> = [
    {
      name: RoleName.CUSTOMER,
      description: 'Standard shopper account',
      permissions: ['catalog:read', 'cart:manage', 'orders:own', 'bookings:own'],
    },
    {
      name: RoleName.STAFF,
      description: 'Boutique staff with order and booking operations',
      permissions: ['orders:manage', 'bookings:manage', 'inventory:read'],
    },
    {
      name: RoleName.MANAGER,
      description: 'Store manager with catalog, inventory, and analytics access',
      permissions: ['products:manage', 'inventory:manage', 'orders:manage', 'analytics:read'],
    },
    {
      name: RoleName.ADMIN,
      description: 'Full platform administrator',
      permissions: ['*'],
    },
  ];

  const roles = new Map<RoleName, string>();
  for (const r of roleDefs) {
    const record = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description, permissions: r.permissions },
      create: r,
    });
    roles.set(r.name, record.id);
  }

  // 2. Demo Users
  const adminPasswordHash = await bcrypt.hash('Admin@12345', 10);
  const managerPasswordHash = await bcrypt.hash('Manager@12345', 10);
  const customerPasswordHash = await bcrypt.hash('Customer@12345', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@aziyahboutique.com' },
    update: {},
    create: {
      email: 'admin@aziyahboutique.com',
      passwordHash: adminPasswordHash,
      firstName: 'Aziyah',
      lastName: 'Director',
      phone: '+91 98765 00001',
      roleId: roles.get(RoleName.ADMIN)!,
      segment: 'INTERNAL',
    },
  });

  await prisma.user.upsert({
    where: { email: 'manager@aziyahboutique.com' },
    update: {},
    create: {
      email: 'manager@aziyahboutique.com',
      passwordHash: managerPasswordHash,
      firstName: 'Zoya',
      lastName: 'Merchant',
      phone: '+91 98765 00002',
      roleId: roles.get(RoleName.MANAGER)!,
      segment: 'INTERNAL',
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@aziyahboutique.com' },
    update: {},
    create: {
      email: 'customer@aziyahboutique.com',
      passwordHash: customerPasswordHash,
      firstName: 'Ananya',
      lastName: 'Kapoor',
      phone: '+91 98201 44512',
      roleId: roles.get(RoleName.CUSTOMER)!,
      segment: 'VIP',
    },
  });

  const existingAddressCount = await prisma.address.count({ where: { userId: customerUser.id } });
  if (existingAddressCount === 0) {
    await prisma.address.create({
      data: {
        userId: customerUser.id,
        label: 'Residence',
        fullName: 'Ananya Kapoor',
        phone: '+91 98201 44512',
        line1: '402 Ivory Crest, Pali Hill',
        line2: 'Bandra West',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400050',
        country: 'India',
        isDefault: true,
      },
    });
  }

  // 3. Categories & Subcategories (matching PRD Section 3)
  const mainCategories = [
    {
      name: 'Women',
      slug: 'women',
      description: 'Graceful silhouettes, handloom sarees, and refined contemporary wear.',
      imageUrl: img('women-silk-saree.png'),
      sortOrder: 1,
      translations: {
        ta: { name: 'பெண்கள்', description: 'பட்டுப் புடவைகள் மற்றும் நவீன ஆடைகள்.' },
        hi: { name: 'महिलाएं', description: 'हैंडलूम साड़ियाँ और आधुनिक परिधान।' },
      },
      children: [
        { name: 'Dresses', slug: 'women-dresses', sortOrder: 1, imageUrl: img('women-ivory-dress.png') },
        { name: 'Sarees', slug: 'women-sarees', sortOrder: 2, imageUrl: img('women-silk-saree.png') },
        { name: 'Kurtis', slug: 'women-kurtis', sortOrder: 3, imageUrl: img('chanderi-kurti.png') },
        { name: 'Tops', slug: 'women-tops', sortOrder: 4, imageUrl: img('silk-wrap-top.png') },
        { name: 'Jeans', slug: 'women-jeans', sortOrder: 5, imageUrl: img('selvedge-denim.png') },
      ],
    },
    {
      name: 'Men',
      slug: 'men',
      description: 'Architectural tailoring, crisp linens, and artisanal ethnic ensembles.',
      imageUrl: img('men-tailored-ethnic.png'),
      sortOrder: 2,
      translations: {
        ta: { name: 'ஆண்கள்', description: 'நேர்த்தியான தையல் மற்றும் லினன் ஆடைகள்.' },
        hi: { name: 'पुरुष', description: 'बेहतरीन टेलरिंग और लिनन परिधान।' },
      },
      children: [
        { name: 'Shirts', slug: 'men-shirts', sortOrder: 1, imageUrl: img('belgian-linen-shirt.png') },
        { name: 'T-shirts', slug: 'men-t-shirts', sortOrder: 2, imageUrl: img('supima-tee.png') },
        { name: 'Jeans', slug: 'men-jeans', sortOrder: 3, imageUrl: img('selvedge-denim.png') },
        { name: 'Trousers', slug: 'men-trousers', sortOrder: 4, imageUrl: img('savile-trousers.png') },
        { name: 'Ethnic Wear', slug: 'men-ethnic-wear', sortOrder: 5, imageUrl: img('men-tailored-ethnic.png') },
      ],
    },
    {
      name: 'Unisex',
      slug: 'unisex',
      description: 'Gender-fluid essentials crafted in heavyweight organic cotton and cashmere blends.',
      imageUrl: img('unisex-lounge-hoodie.png'),
      sortOrder: 3,
      translations: {
        ta: { name: 'யுனிசெக்ஸ்', description: 'அனைவருக்குமான காஷ்மீர் மற்றும் பருத்தி ஆடைகள்.' },
        hi: { name: 'यूनिसेक्स', description: 'ऑर्गेनिक कॉटन और कश्मीरी एसेंशियल्स।' },
      },
      children: [
        { name: 'T-shirts', slug: 'unisex-t-shirts', sortOrder: 1, imageUrl: img('supima-tee.png') },
        { name: 'Hoodies', slug: 'unisex-hoodies', sortOrder: 2, imageUrl: img('unisex-lounge-hoodie.png') },
        { name: 'Accessories', slug: 'unisex-accessories', sortOrder: 3, imageUrl: img('luxury-leather-tote.png') },
      ],
    },
    {
      name: 'Accessories',
      slug: 'accessories',
      description: 'Hand-finished leather totes, heritage belts, and understated accents.',
      imageUrl: img('luxury-leather-tote.png'),
      sortOrder: 4,
      translations: {
        ta: { name: 'அணிகலன்கள்', description: 'கைவினை தோல் பைகள் மற்றும் பெல்ட்கள்.' },
        hi: { name: 'एक्सेसरीज़', description: 'हैंड-फिनिश्ड लेदर बैग और बेल्ट।' },
      },
      children: [
        { name: 'Bags', slug: 'accessories-bags', sortOrder: 1, imageUrl: img('luxury-leather-tote.png') },
        { name: 'Belts', slug: 'accessories-belts', sortOrder: 2, imageUrl: img('reversible-dress-belt.png') },
        { name: 'Watches', slug: 'accessories-watches', sortOrder: 3, imageUrl: img('luxury-leather-tote.png') },
        { name: 'Fashion Accessories', slug: 'accessories-fashion', sortOrder: 4, imageUrl: img('luxury-leather-tote.png') },
      ],
    },
    {
      name: 'New Arrivals',
      slug: 'new-arrivals',
      description: 'Fresh seasonal arrivals from the Boutique Moments atelier.',
      imageUrl: img('hero-boutique-moments.png'),
      sortOrder: 5,
      children: [{ name: 'Latest Collections', slug: 'latest-collections', sortOrder: 1, imageUrl: img('hero-boutique-moments.png') }],
    },
    {
      name: 'Sale',
      slug: 'sale',
      description: 'Archive pieces and curated seasonal markdowns.',
      imageUrl: img('women-ivory-dress.png'),
      sortOrder: 6,
      children: [{ name: 'Discounted Products', slug: 'discounted-products', sortOrder: 1, imageUrl: img('women-ivory-dress.png') }],
    },
  ];

  const categoryBySlug = new Map<string, string>();
  for (const cat of mainCategories) {
    const parent = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        ...('translations' in cat ? { translations: cat.translations } : {}),
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        ...('translations' in cat ? { translations: cat.translations } : {}),
      },
    });
    categoryBySlug.set(cat.slug, parent.id);

    for (const child of cat.children) {
      const sub = await prisma.category.upsert({
        where: { slug: child.slug },
        update: {
          name: child.name,
          parentId: parent.id,
          imageUrl: child.imageUrl,
          sortOrder: child.sortOrder,
        },
        create: {
          name: child.name,
          slug: child.slug,
          parentId: parent.id,
          imageUrl: child.imageUrl,
          sortOrder: child.sortOrder,
        },
      });
      categoryBySlug.set(child.slug, sub.id);
    }
  }

  // 4. Products, Variants, Images & Inventory
  const productSeeds = [
    {
      name: 'Zari Champagne Banarasi Silk Saree',
      slug: 'zari-champagne-banarasi-silk-saree',
      shortDescription: 'Handwoven pure Katan silk draped in luminous champagne gold zari.',
      description:
        'Woven over 140 atelier hours in Varanasi for the Boutique Moments collection, this pure Katan silk saree features delicate antique zari motifs, a sculpted border, and an unstitched matching silk blouse piece.',
      basePrice: 18500,
      salePrice: 15900,
      material: '100% Pure Katan Mulberry Silk',
      careInstructions: 'Dry clean only. Store wrapped in breathable muslin cloth.',
      collectionTag: 'Boutique Moments Festive',
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      categorySlug: 'women-sarees',
      images: [img('women-silk-saree.png'), img('hero-boutique-moments.png')],
      variants: [
        { sku: 'AZ-SAR-CG-FS', size: 'Free Size', color: 'Champagne Gold', colorHex: '#C6A76B', stock: 14 },
        { sku: 'AZ-SAR-IV-FS', size: 'Free Size', color: 'Warm Ivory', colorHex: '#F3EDE2', stock: 4 },
      ],
    },
    {
      name: 'Ivory Silk Draped Evening Dress',
      slug: 'ivory-silk-draped-evening-dress',
      shortDescription: 'Bias-cut fluid crepe satin midi dress with architectural shoulder pleats.',
      description:
        'Designed for intimate soirees and evening celebrations, this bias-cut silk dress skims the silhouette gracefully with hidden side zip closure and soft habotai lining.',
      basePrice: 12400,
      salePrice: null,
      material: 'Silk Crepe Satin with Mulberry Lining',
      careInstructions: 'Dry clean recommended. Steam gently on low heat.',
      collectionTag: 'Boutique Moments Evening',
      isNewArrival: true,
      isTrending: true,
      isBestSeller: false,
      isFeatured: true,
      categorySlug: 'women-dresses',
      images: [img('women-ivory-dress.png')],
      variants: [
        { sku: 'AZ-DRS-IV-S', size: 'S', color: 'Warm Ivory', colorHex: '#F8F5F0', stock: 9 },
        { sku: 'AZ-DRS-IV-M', size: 'M', color: 'Warm Ivory', colorHex: '#F8F5F0', stock: 12 },
        { sku: 'AZ-DRS-IV-L', size: 'L', color: 'Warm Ivory', colorHex: '#F8F5F0', stock: 3 },
      ],
    },
    {
      name: 'Chanderi Gold-Thread Embroidered Kurti Set',
      slug: 'chanderi-gold-thread-embroidered-kurti-set',
      shortDescription: 'Breathable handloom Chanderi kurti paired with tailored silk trousers.',
      description:
        'Subtle tonal resham and antique gold marodi embroidery elevate this contemporary Chanderi kurti silhouette—ideal for daytime celebrations and gallery receptions.',
      basePrice: 7800,
      salePrice: 6490,
      material: 'Handwoven Chanderi Silk Cotton',
      careInstructions: 'Gentle dry clean only.',
      collectionTag: 'Heritage Craft',
      isNewArrival: false,
      isTrending: true,
      isBestSeller: true,
      isFeatured: false,
      categorySlug: 'women-kurtis',
      images: [img('chanderi-kurti.png'), img('women-silk-saree.png')],
      variants: [
        { sku: 'AZ-KRT-BG-S', size: 'S', color: 'Soft Beige', colorHex: '#E9DFD2', stock: 15 },
        { sku: 'AZ-KRT-BG-M', size: 'M', color: 'Soft Beige', colorHex: '#E9DFD2', stock: 18 },
        { sku: 'AZ-KRT-BG-L', size: 'L', color: 'Soft Beige', colorHex: '#E9DFD2', stock: 7 },
      ],
    },
    {
      name: 'Atelier Tailored Silk Wrap Top',
      slug: 'atelier-tailored-silk-wrap-top',
      shortDescription: 'Minimalist draped wrap blouse with mother-of-pearl cuff buttons.',
      description:
        'Pairs effortlessly with high-waisted tailored trousers or heritage denim for elevated day-to-night dressing.',
      basePrice: 4600,
      salePrice: null,
      material: 'Organic Silk Twill',
      careInstructions: 'Cold hand wash or dry clean.',
      collectionTag: 'Modern Wardrobe',
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: false,
      categorySlug: 'women-tops',
      images: [img('silk-wrap-top.png')],
      variants: [
        { sku: 'AZ-TOP-CH-S', size: 'S', color: 'Charcoal', colorHex: '#1C1C1C', stock: 11 },
        { sku: 'AZ-TOP-CH-M', size: 'M', color: 'Charcoal', colorHex: '#1C1C1C', stock: 14 },
      ],
    },
    {
      name: 'Noor Charcoal Raw Silk Bandhgala',
      slug: 'noor-charcoal-raw-silk-bandhgala',
      shortDescription: 'Structured Jodhpuri bandhgala jacket with hand-burnished brass buttons.',
      description:
        'Tailored with canvas chest construction for sharp structure, the Noor Bandhgala brings quiet architectural luxury to weddings and formal evenings.',
      basePrice: 16800,
      salePrice: null,
      material: '100% Tussar Raw Silk',
      careInstructions: 'Specialist dry clean only.',
      collectionTag: 'Boutique Moments Groom & Evening',
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      categorySlug: 'men-ethnic-wear',
      images: [img('men-tailored-ethnic.png')],
      variants: [
        { sku: 'AZ-BGL-CH-38', size: '38', color: 'Charcoal Black', colorHex: '#1C1C1C', stock: 8 },
        { sku: 'AZ-BGL-CH-40', size: '40', color: 'Charcoal Black', colorHex: '#1C1C1C', stock: 10 },
        { sku: 'AZ-BGL-CH-42', size: '42', color: 'Charcoal Black', colorHex: '#1C1C1C', stock: 2 },
      ],
    },
    {
      name: 'Amalfi Ivory Belgian Linen Shirt',
      slug: 'amalfi-ivory-belgian-linen-shirt',
      shortDescription: 'Breathable long-staple Belgian flax linen shirt with hidden placket.',
      description:
        'Pre-washed for immediate softness, cut with a relaxed tailored fit and subtle gusset detailing.',
      basePrice: 4900,
      salePrice: 4200,
      material: '100% Belgian Flax Linen',
      careInstructions: 'Gentle cold machine wash, line dry in shade.',
      collectionTag: 'Summer Resort',
      isNewArrival: false,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      categorySlug: 'men-shirts',
      images: [img('belgian-linen-shirt.png')],
      variants: [
        { sku: 'AZ-MSH-IV-M', size: 'M', color: 'Warm Ivory', colorHex: '#F8F5F0', stock: 20 },
        { sku: 'AZ-MSH-IV-L', size: 'L', color: 'Warm Ivory', colorHex: '#F8F5F0', stock: 16 },
        { sku: 'AZ-MSH-SD-L', size: 'L', color: 'Sandstone', colorHex: '#D8C8B4', stock: 10 },
      ],
    },
    {
      name: 'Savile Pleated Wool-Blend Trousers',
      slug: 'savile-pleated-wool-blend-trousers',
      shortDescription: 'Double-pleated tailored trousers with side tab waist adjusters.',
      description:
        'Crafted for fluid drape and enduring crease recovery, pairing naturally with crisp shirting or evening jackets.',
      basePrice: 6200,
      salePrice: null,
      material: 'Fine Merino Wool & Tencel Blend',
      careInstructions: 'Dry clean only.',
      collectionTag: 'Modern Wardrobe',
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: false,
      categorySlug: 'men-trousers',
      images: [img('savile-trousers.png')],
      variants: [
        { sku: 'AZ-TRS-ES-32', size: '32', color: 'Espresso', colorHex: '#3B3028', stock: 12 },
        { sku: 'AZ-TRS-ES-34', size: '34', color: 'Espresso', colorHex: '#3B3028', stock: 9 },
      ],
    },
    {
      name: 'Atelier Heavyweight Cashmere-Cotton Hoodie',
      slug: 'atelier-heavyweight-cashmere-cotton-hoodie',
      shortDescription: 'Unisex 460gsm organic cotton & cashmere lounge hoodie in Soft Beige.',
      description:
        'Dropped shoulders, double-lined structured hood, and tonal embroidered Aziyah crest for effortless travel and weekend dressing.',
      basePrice: 5800,
      salePrice: 4950,
      material: '90% Organic Combed Cotton, 10% Cashmere',
      careInstructions: 'Cold gentle wash, dry flat.',
      collectionTag: 'Boutique Moments Essentials',
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      categorySlug: 'unisex-hoodies',
      images: [img('unisex-lounge-hoodie.png')],
      variants: [
        { sku: 'AZ-HOD-BG-S', size: 'S', color: 'Soft Beige', colorHex: '#E9DFD2', stock: 14 },
        { sku: 'AZ-HOD-BG-M', size: 'M', color: 'Soft Beige', colorHex: '#E9DFD2', stock: 22 },
        { sku: 'AZ-HOD-CH-L', size: 'L', color: 'Charcoal Black', colorHex: '#1C1C1C', stock: 11 },
      ],
    },
    {
      name: 'Supima Signature Oversized Tee',
      slug: 'supima-signature-oversized-tee',
      shortDescription: 'Boxy unisex Supima cotton jersey tee with mercerized silk-smooth finish.',
      description:
        'Knitted at 260gsm for a clean architectural drape that holds its collar shape season after season.',
      basePrice: 2400,
      salePrice: null,
      material: '100% Mercerized Supima Cotton',
      careInstructions: 'Machine wash cold inside out.',
      collectionTag: 'Boutique Moments Essentials',
      isNewArrival: false,
      isTrending: false,
      isBestSeller: true,
      isFeatured: false,
      categorySlug: 'unisex-t-shirts',
      images: [img('supima-tee.png')],
      variants: [
        { sku: 'AZ-TEE-IV-M', size: 'M', color: 'Warm Ivory', colorHex: '#F8F5F0', stock: 28 },
        { sku: 'AZ-TEE-CH-L', size: 'L', color: 'Charcoal Black', colorHex: '#1C1C1C', stock: 25 },
      ],
    },
    {
      name: 'Palazzo Full-Grain Leather Tote',
      slug: 'palazzo-full-grain-leather-tote',
      shortDescription: 'Structured cognac leather tote with brushed champagne gold hardware.',
      description:
        'Handcrafted from vegetable-tanned Italian grain leather with suede-lined interior compartments sized for laptops and daily essentials.',
      basePrice: 11900,
      salePrice: 9900,
      material: 'Vegetable-Tanned Full-Grain Leather',
      careInstructions: 'Wipe with dry cloth; condition semi-annually.',
      collectionTag: 'Atelier Leather',
      isNewArrival: true,
      isTrending: true,
      isBestSeller: true,
      isFeatured: true,
      categorySlug: 'accessories-bags',
      images: [img('luxury-leather-tote.png')],
      variants: [
        { sku: 'AZ-BAG-TN-OS', size: 'One Size', color: 'Cognac Tan', colorHex: '#A66A3E', stock: 7 },
        { sku: 'AZ-BAG-CH-OS', size: 'One Size', color: 'Charcoal Black', colorHex: '#1C1C1C', stock: 4 },
      ],
    },
    {
      name: 'Aurelia Champagne Reversible Dress Belt',
      slug: 'aurelia-champagne-reversible-dress-belt',
      shortDescription: 'Reversible black/cognac calfskin belt with solid brass buckle.',
      description:
        'Effortlessly twists between Charcoal Black and Cognac Tan to complement tailored trousers or draped dresses.',
      basePrice: 3600,
      salePrice: null,
      material: 'Full-Grain Calfskin & Brushed Brass',
      careInstructions: 'Store coiled away from direct moisture.',
      collectionTag: 'Atelier Leather',
      isNewArrival: false,
      isTrending: false,
      isBestSeller: false,
      isFeatured: false,
      categorySlug: 'accessories-belts',
      images: [img('reversible-dress-belt.png')],
      variants: [
        { sku: 'AZ-BLT-RV-M', size: 'M (32-34)', color: 'Black / Cognac', colorHex: '#2A2421', stock: 19 },
        { sku: 'AZ-BLT-RV-L', size: 'L (36-38)', color: 'Black / Cognac', colorHex: '#2A2421', stock: 13 },
      ],
    },
    {
      name: 'Selvedge Indigo Sculpted Denim',
      slug: 'selvedge-indigo-sculpted-denim',
      shortDescription: 'High-rise tailored straight-leg Japanese selvedge denim.',
      description:
        'Clean dark rinse selvedge denim with antique gold rivets and gentle elastane comfort.',
      basePrice: 5400,
      salePrice: 4590,
      material: '98% Japanese Cotton Denim, 2% Elastane',
      careInstructions: 'Cold wash separately inside out.',
      collectionTag: 'Modern Wardrobe',
      isNewArrival: false,
      isTrending: true,
      isBestSeller: false,
      isFeatured: false,
      categorySlug: 'women-jeans',
      images: [img('selvedge-denim.png')],
      variants: [
        { sku: 'AZ-JNS-IN-28', size: '28', color: 'Deep Indigo', colorHex: '#222B3B', stock: 12 },
        { sku: 'AZ-JNS-IN-30', size: '30', color: 'Deep Indigo', colorHex: '#222B3B', stock: 15 },
      ],
    },
  ];

  const createdProductIds: string[] = [];
  const seededVariants: Array<{
    id: string;
    productId: string;
    productName: string;
    sku: string;
    size: string;
    color: string;
    price: number;
    imageUrl: string;
  }> = [];

  for (const item of productSeeds) {
    const categoryId = categoryBySlug.get(item.categorySlug)!;
    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });

    if (existing) {
      await prisma.productImage.deleteMany({ where: { productId: existing.id } });
      await prisma.productImage.createMany({
        data: item.images.map((url, idx) => ({
          productId: existing.id,
          url,
          altText: `${item.name} view ${idx + 1}`,
          isPrimary: idx === 0,
          sortOrder: idx,
        })),
      });
      createdProductIds.push(existing.id);
      const firstVariant = await prisma.productVariant.findFirst({ where: { productId: existing.id } });
      if (firstVariant) {
        seededVariants.push({
          id: firstVariant.id,
          productId: existing.id,
          productName: existing.name,
          sku: firstVariant.sku,
          size: firstVariant.size,
          color: firstVariant.color,
          price: Number(item.salePrice ?? item.basePrice),
          imageUrl: item.images[0],
        });
      }
      continue;
    }

    const product = await prisma.product.create({
      data: {
        name: item.name,
        slug: item.slug,
        shortDescription: item.shortDescription,
        description: item.description,
        basePrice: item.basePrice,
        salePrice: item.salePrice,
        material: item.material,
        careInstructions: item.careInstructions,
        collectionTag: item.collectionTag,
        isNewArrival: item.isNewArrival,
        isTrending: item.isTrending,
        isBestSeller: item.isBestSeller,
        isFeatured: item.isFeatured,
        isPublished: true,
        ratingAverage: 4.8,
        reviewCount: 1,
        categoryId,
        images: {
          create: item.images.map((url, idx) => ({
            url,
            altText: `${item.name} view ${idx + 1}`,
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        },
        variants: {
          create: item.variants.map((v) => ({
            sku: v.sku,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            material: item.material,
            inventory: {
              create: {
                quantity: v.stock,
                lowStockThreshold: 5,
              },
            },
          })),
        },
      },
      include: { variants: { include: { inventory: true } } },
    });

    createdProductIds.push(product.id);

    for (const v of product.variants) {
      if (v.inventory) {
        await prisma.stockMovement.create({
          data: {
            inventoryId: v.inventory.id,
            variantId: v.id,
            type: StockMovementType.RESTOCK,
            quantityDelta: v.inventory.quantity,
            previousStock: 0,
            newStock: v.inventory.quantity,
            reason: 'Initial Boutique Moments atelier opening stock',
            createdByUserId: adminUser.id,
          },
        });
      }
    }

    if (product.variants[0]) {
      seededVariants.push({
        id: product.variants[0].id,
        productId: product.id,
        productName: product.name,
        sku: product.variants[0].sku,
        size: product.variants[0].size,
        color: product.variants[0].color,
        price: Number(item.salePrice ?? item.basePrice),
        imageUrl: item.images[0],
      });
    }

    // Add an initial review
    await prisma.review.create({
      data: {
        productId: product.id,
        userId: customerUser.id,
        rating: 5,
        title: 'Impeccable craftsmanship',
        comment:
          'The fabric drape and finishing feel truly bespoke. Packaged beautifully in warm ivory linen.',
        isVerifiedPurchase: true,
      },
    });
  }

  // 5. Coupons
  await prisma.coupon.upsert({
    where: { code: 'BOUTIQUE10' },
    update: {},
    create: {
      code: 'BOUTIQUE10',
      description: '10% privilege on Boutique Moments orders above ₹5,000',
      type: CouponType.PERCENTAGE,
      value: 10,
      minOrderAmount: 5000,
      maxDiscount: 3000,
      usageLimit: 500,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'AZIYAH500' },
    update: {},
    create: {
      code: 'AZIYAH500',
      description: 'Flat ₹500 welcome privilege on your first Aziyah order',
      type: CouponType.FIXED,
      value: 500,
      minOrderAmount: 2500,
      usageLimit: 1000,
      isActive: true,
    },
  });

  // 6. Banners
  const existingBanners = await prisma.banner.count();
  if (existingBanners === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: 'Boutique Moments — The Atelier Edit',
          subtitle:
            'Handloom Katan silks, architectural tailoring, and quiet luxury crafted for unforgettable moments.',
          imageUrl: img('hero-boutique-moments.png'),
          ctaLabel: 'Explore New Arrivals',
          ctaUrl: '/new-arrivals',
          placement: 'HOME_HERO',
          isActive: true,
          sortOrder: 1,
        },
        {
          title: 'Private Bridal & Bespoke Styling',
          subtitle:
            'Reserve a one-on-one session with our master tailors and fashion directors in Mumbai or virtually.',
          imageUrl: img('women-silk-saree.png'),
          ctaLabel: 'Book an Appointment',
          ctaUrl: '/appointments',
          placement: 'HOME_PROMO',
          isActive: true,
          sortOrder: 2,
        },
      ],
    });
  }

  // 7. Sample Order (so Admin Dashboard & Order Tracking are populated immediately)
  const existingOrder = await prisma.order.findUnique({ where: { orderNumber: 'AZB-2026-1001' } });
  if (!existingOrder && seededVariants.length >= 2) {
    const v1 = seededVariants[0];
    const v2 = seededVariants[7] ?? seededVariants[1];
    const subtotal = v1.price + v2.price;
    const taxAmount = Math.round(subtotal * 0.12);
    const totalAmount = subtotal + taxAmount;

    await prisma.order.create({
      data: {
        orderNumber: 'AZB-2026-1001',
        userId: customerUser.id,
        status: OrderStatus.CONFIRMED,
        paymentMethod: PaymentMethod.ONLINE,
        paymentStatus: PaymentStatus.PAID,
        subtotal,
        discountAmount: 0,
        shippingFee: 0,
        taxAmount,
        totalAmount,
        shippingAddress: {
          fullName: 'Ananya Kapoor',
          phone: '+91 98201 44512',
          line1: '402 Ivory Crest, Pali Hill',
          line2: 'Bandra West',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400050',
          country: 'India',
        },
        notes: 'Please gift-wrap in signature ivory ribbon.',
        items: {
          create: [
            {
              productId: v1.productId,
              variantId: v1.id,
              productName: v1.productName,
              variantLabel: `${v1.size} / ${v1.color}`,
              sku: v1.sku,
              imageUrl: v1.imageUrl,
              quantity: 1,
              unitPrice: v1.price,
              totalPrice: v1.price,
            },
            {
              productId: v2.productId,
              variantId: v2.id,
              productName: v2.productName,
              variantLabel: `${v2.size} / ${v2.color}`,
              sku: v2.sku,
              imageUrl: v2.imageUrl,
              quantity: 1,
              unitPrice: v2.price,
              totalPrice: v2.price,
            },
          ],
        },
        payment: {
          create: {
            method: PaymentMethod.ONLINE,
            status: PaymentStatus.PAID,
            provider: 'mock-razorpay',
            providerOrderId: 'order_mock_AZB1001',
            providerPaymentId: 'pay_mock_AZB1001',
            amount: totalAmount,
            currency: 'INR',
            paidAt: new Date(),
          },
        },
        shipment: {
          create: {
            status: ShipmentStatus.PACKED,
            carrier: 'BlueDart Luxury Express',
            trackingNumber: 'BD-AZB-8891042',
            estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          },
        },
      },
    });
  }

  // 8. Sample Booking & Notification
  const existingBooking = await prisma.booking.findUnique({ where: { bookingNumber: 'BKG-2026-301' } });
  if (!existingBooking) {
    await prisma.booking.create({
      data: {
        bookingNumber: 'BKG-2026-301',
        userId: customerUser.id,
        type: BookingType.BRIDAL_TROUSSEAU,
        status: BookingStatus.CONFIRMED,
        customerName: 'Ananya Kapoor',
        customerEmail: 'customer@aziyahboutique.com',
        customerPhone: '+91 98201 44512',
        preferredDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        assignedDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        garmentCategory: 'Sarees & Bespoke Bridal Blouse',
        customizationNotes: 'Looking for champagne gold zari drape with custom hand-embroidered neckline.',
      },
    });
  }

  const notifCount = await prisma.notification.count({ where: { userId: customerUser.id } });
  if (notifCount === 0) {
    await prisma.notification.create({
      data: {
        userId: customerUser.id,
        type: NotificationType.ORDER,
        title: 'Order AZB-2026-1001 Confirmed',
        message: 'Your Boutique Moments pieces are packed and awaiting courier pickup.',
        linkUrl: '/orders',
      },
    });
  }

  // 9. Store Settings
  const defaultSettings = [
    {
      key: 'store_info',
      value: {
        brandName: 'Aziyah Boutique',
        collectionTagline: 'Boutique Moments',
        email: 'concierge@aziyahboutique.com',
        phone: '+91 98765 43210',
        address: '14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001',
        currency: 'INR',
      },
    },
    {
      key: 'shipping_config',
      value: {
        freeShippingThreshold: 5000,
        standardShippingFee: 250,
        expressShippingFee: 550,
        codEnabled: true,
      },
    },
    {
      key: 'tax_config',
      value: {
        gstRatePercent: 12,
        pricesIncludeTax: false,
      },
    },
    {
      key: 'payment_config',
      value: {
        provider: process.env.PAYMENT_PROVIDER || 'mock',
        onlineEnabled: true,
        codEnabled: true,
      },
    },
    {
      key: 'announcement_bar',
      value: {
        enabled: true,
        linkUrl: '/new-arrivals',
        text: {
          en: 'Complimentary shipping on eligible orders | Discover the new collection · Use code BOUTIQUE10',
          ta: 'தகுதியான ஆர்டர்களுக்கு இலவச டெலிவரி | புதிய தொகுப்பைக் காண்க · BOUTIQUE10',
          hi: 'योग्य ऑर्डर पर निःशुल्क डिलीवरी | नया कलेक्शन देखें · कोड: BOUTIQUE10',
        },
      },
    },
  ];

  for (const s of defaultSettings) {
    await prisma.storeSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  console.log('Seed complete! Demo accounts:');
  console.log('  Admin:    admin@aziyahboutique.com / Admin@12345');
  console.log('  Manager:  manager@aziyahboutique.com / Manager@12345');
  console.log('  Customer: customer@aziyahboutique.com / Customer@12345');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
