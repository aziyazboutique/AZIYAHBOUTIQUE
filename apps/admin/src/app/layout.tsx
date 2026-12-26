'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Inter, Playfair_Display } from 'next/font/google';
import { useState } from 'react';
import { AdminShell } from '@/components/AdminShell';
import './globals.css';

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

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 20_000, retry: 1 },
        },
      }),
  );

  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body>
        <QueryClientProvider client={queryClient}>
          <AdminShell>{children}</AdminShell>
        </QueryClientProvider>
      </body>
    </html>
  );
}
