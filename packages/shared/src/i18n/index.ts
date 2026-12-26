import { Locale } from '../formatters';
import { enMessages, TranslationSchema } from './en';
import { hiMessages } from './hi';
import { taMessages } from './ta';

export const TRANSLATIONS: Record<Locale, TranslationSchema> = {
  en: enMessages,
  ta: taMessages,
  hi: hiMessages,
};

export const SUPPORTED_LOCALES: Array<{ code: Locale; label: string; nativeLabel: string }> = [
  { code: 'en', label: 'English', nativeLabel: 'EN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export function getMessages(locale: Locale = 'en'): TranslationSchema {
  return TRANSLATIONS[locale] ?? enMessages;
}

export function translateCategoryName(slug: string, fallbackName: string, locale: Locale): string {
  if (locale === 'en') return fallbackName;
  const dict = getMessages(locale).categories;
  return dict[slug.toLowerCase()] || fallbackName;
}
