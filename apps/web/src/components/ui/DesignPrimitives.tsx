'use client';

import { formatCurrency } from '@aziyah/shared';
import { ChevronRight, Loader2, X } from 'lucide-react';
import Link from 'next/link';
import { ButtonHTMLAttributes, ReactNode } from 'react';
import { useAppStore } from '@/store/useAppStore';

export function Button({
  variant = 'primary',
  loading = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'gold' | 'icon';
  loading?: boolean;
}) {
  const styles = {
    primary: 'btn-primary',
    secondary: 'btn-outline',
    gold: 'btn-gold',
    icon: 'inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[3px] border border-borderWarm bg-white text-charcoal hover:border-champagne transition-colors disabled:opacity-50',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${styles[variant]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
      {children}
    </button>
  );
}

export function PriceDisplay({
  price,
  compareAtPrice,
  className = '',
}: {
  price: number;
  compareAtPrice?: number | null;
  className?: string;
}) {
  const currency = useAppStore((s) => s.currency);
  return (
    <span className={`inline-flex items-baseline gap-2 ${className}`}>
      <span className="font-semibold text-charcoal">{formatCurrency(price, currency)}</span>
      {compareAtPrice && compareAtPrice > price && (
        <span className="text-xs text-muted line-through">
          {formatCurrency(compareAtPrice, currency)}
        </span>
      )}
    </span>
  );
}

export function DiscountBadge({ percent }: { percent: number }) {
  if (percent <= 0) return null;
  return (
    <span className="bg-champagne text-charcoal text-[10px] tracking-[0.16em] uppercase px-2.5 py-1 rounded-[2px] font-semibold">
      -{percent}%
    </span>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted mb-6">
      {items.map((item, idx) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="w-3.5 h-3.5" />}
          {item.href ? (
            <Link href={item.href} className="hover:text-charcoal transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-charcoal font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-borderWarm rounded-[8px] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-borderWarm">
          {title ? <h2 className="font-serif text-xl text-charcoal">{title}</h2> : <span />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-charcoal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="luxury-card overflow-hidden animate-pulse">
      <div className="aspect-[3/4] bg-beige/50" />
      <div className="p-4 space-y-2">
        <div className="h-3 w-1/3 bg-beige/60 rounded" />
        <div className="h-4 w-3/4 bg-beige/60 rounded" />
        <div className="h-4 w-1/4 bg-beige/60 rounded" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="bg-white border border-borderWarm rounded-[4px] p-12 text-center space-y-3">
      <h3 className="font-serif text-2xl text-charcoal">{title}</h3>
      <p className="text-sm text-muted max-w-md mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-white border border-red-200 rounded-[4px] p-10 text-center space-y-3">
      <h3 className="font-serif text-xl text-charcoal">Unable to load right now</h3>
      <p className="text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
