export type Locale = 'en' | 'ta' | 'hi';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export const CURRENCY_RATES: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0095,
};

export function convertFromInr(amountInr: number | string, currency: CurrencyCode = 'INR'): number {
  const num = typeof amountInr === 'string' ? Number(amountInr) : amountInr;
  if (!Number.isFinite(num)) return 0;
  const rate = CURRENCY_RATES[currency] ?? 1;
  return num * rate;
}

export function formatCurrency(amountInr: number | string, currency: CurrencyCode | string = 'INR'): string {
  const code = (currency in CURRENCY_RATES ? currency : 'INR') as CurrencyCode;
  const converted = convertFromInr(amountInr, code);
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    maximumFractionDigits: code === 'INR' ? 0 : 2,
  }).format(converted);
}

export function formatDate(isoDate: string | Date, locale: Locale = 'en'): string {
  const d = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(d.getTime())) return '';
  const intlLocale = locale === 'ta' ? 'ta-IN' : locale === 'hi' ? 'hi-IN' : 'en-IN';
  return d.toLocaleDateString(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getEffectivePrice(basePrice: number, salePrice?: number | null, override?: number | null): number {
  if (override !== null && override !== undefined && override > 0) {
    return override;
  }
  if (salePrice !== null && salePrice !== undefined && salePrice > 0 && salePrice < basePrice) {
    return salePrice;
  }
  return basePrice;
}

export function getDiscountPercent(basePrice: number, salePrice?: number | null): number {
  if (!salePrice || salePrice >= basePrice || basePrice <= 0) return 0;
  return Math.round(((basePrice - salePrice) / basePrice) * 100);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export interface TranslatableContent {
  name?: string;
  description?: string | null;
  shortDescription?: string | null;
  translations?: Record<string, { name?: string; description?: string; shortDescription?: string }> | null;
}

export function getLocalizedText(
  item: TranslatableContent,
  field: 'name' | 'description' | 'shortDescription',
  locale: Locale,
): string {
  if (locale !== 'en' && item.translations && item.translations[locale]?.[field]) {
    return item.translations[locale]![field]!;
  }
  return (item[field] as string) || '';
}
