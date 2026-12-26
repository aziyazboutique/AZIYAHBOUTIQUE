export const BRAND = {
  name: 'Aziyah Boutique',
  wordmark: 'Boutique Moments',
  monogram: 'BM',
  collectionTagline: 'Boutique Moments',
  tagline: 'Style is a Moment. Make it Yours.',
  alternativeTaglines: [
    'Discover Your Signature Style.',
    'Elegance in Every Detail.',
    'Fashion That Feels Like You.',
  ],
  fullTitle: 'Aziyah Boutique — Boutique Moments',
  supportEmail: 'concierge@aziyahboutique.com',
  supportPhone: '+91 98765 43210',
  city: 'Mumbai, India',
  currency: 'INR',
  currencySymbol: '₹',
} as const;

export const DESIGN_TOKENS = {
  colors: {
    primaryBlack: '#1C1C1C',
    charcoalBlack: '#1C1C1C',
    deepCharcoal: '#292725',
    warmIvory: '#F8F5F0',
    champagneGold: '#C6A76B',
    softBeige: '#E9DFD2',
    pureWhite: '#FFFFFF',
    mutedGrey: '#777777',
    borderGrey: '#E5E0D9',
    borderLight: '#E5E0D9',
    espressoDark: '#292725',
    success: '#2F6F4E',
    warning: '#B87A2B',
    danger: '#A63A3A',
  },
  typography: {
    headingFont: 'Playfair Display',
    bodyFont: 'Inter',
    tamilFont: 'Noto Sans Tamil',
    hindiFont: 'Noto Sans Devanagari',
  },
  layout: {
    maxContentWidth: 1440,
    desktopGutter: 64,
    tabletGutter: 32,
    mobileGutter: 18,
    cardRadius: 4,
    buttonRadius: 3,
    modalRadius: 8,
  },
} as const;

export const LOW_STOCK_THRESHOLD = 5;
