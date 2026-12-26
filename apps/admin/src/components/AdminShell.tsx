'use client';

import {
  BarChart3,
  Bell,
  Boxes,
  CalendarClock,
  FolderTree,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquareQuote,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { adminApi } from '@/lib/admin-api';
import { useAdminStore } from '@/store/useAdminStore';
import { cn } from './ui/primitives';

const MENU = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/products', label: 'Products', icon: Package },
  { href: '/categories', label: 'Categories', icon: FolderTree },
  { href: '/collections', label: 'Collections', icon: Layers },
  { href: '/inventory', label: 'Inventory', icon: Boxes },
  { href: '/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/bookings', label: 'Bookings', icon: CalendarClock },
  { href: '/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { href: '/marketing', label: 'Promotions', icon: Megaphone },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/staff', label: 'Staff & Roles', icon: ShieldCheck },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth } = useAdminStore();

  useEffect(() => {
    if (pathname !== '/login' && (!user || (user.role !== 'ADMIN' && user.role !== 'MANAGER'))) {
      router.replace('/login');
    }
  }, [pathname, user, router]);

  if (pathname === '/login') {
    return <>{children}</>;
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted">
        Checking Atelier authorization...
      </div>
    );
  }

  const handleLogout = async () => {
    await adminApi.logout().catch(() => undefined);
    clearAuth();
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex bg-ivory">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-[#292725] text-ivory flex flex-col justify-between border-r border-white/10">
        <div>
          <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
            <svg
              width="36"
              height="36"
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="1.5" y="1.5" width="37" height="37" rx="2" stroke="#C6A76B" strokeWidth="1.2" />
              <text
                x="50%"
                y="55%"
                dominantBaseline="middle"
                textAnchor="middle"
                fill="#F8F5F0"
                fontFamily="Georgia, serif"
                fontSize="16"
                letterSpacing="1.5"
              >
                BM
              </text>
            </svg>
            <div>
              <p className="font-serif text-base tracking-[0.12em] uppercase text-white">
                Aziyah Boutique
              </p>
              <p className="text-[10px] tracking-[0.2em] uppercase text-champagne">
                Boutique Moments
              </p>
            </div>
          </div>

          <nav className="p-3 space-y-0.5">
            {MENU.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3.5 py-2.5 text-xs uppercase tracking-wider rounded-[3px] transition-colors',
                    active
                      ? 'bg-champagne text-charcoal font-semibold'
                      : 'text-ivory/75 hover:bg-white/5 hover:text-white',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="font-medium text-white">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-ivory/50 text-[11px]">{user.role}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 border border-white/20 rounded-[3px] py-2 text-xs uppercase tracking-wider text-ivory hover:bg-white/10"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-borderWarm px-8 py-4 flex items-center justify-between">
          <div className="text-xs uppercase tracking-[0.2em] text-muted">
            Centralized Boutique Console
          </div>
          <a
            href={process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3000'}
            target="_blank"
            rel="noreferrer"
            className="text-xs uppercase tracking-wider text-champagne hover:underline"
          >
            Open Live Storefront →
          </a>
        </header>
        <main className="p-6 sm:p-8 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
