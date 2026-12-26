import type { Metadata } from 'next';
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Tamil, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { QuickViewModal } from '@/components/QuickViewModal';

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ['tamil'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-tamil',
  display: 'swap',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-devanagari',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Aziyah Boutique — Boutique Moments | Style is a Moment. Make it Yours.',
  description:
    'Aziyah Boutique — Boutique Moments. Discover timeless handloom silks, tailored menswear, unisex luxury essentials, and bespoke styling.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} ${notoTamil.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-ivory text-charcoal">
        <Providers>
          <ToastProvider>
            <Navbar />
            <CartDrawer />
            <QuickViewModal />
            <main className="flex-1">{children}</main>
            <Footer />
          </ToastProvider>
        </Providers>
      </body>
    </html>
  );
}
