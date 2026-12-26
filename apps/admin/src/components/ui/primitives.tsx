import { cva, type VariantProps } from 'class-variance-authority';
import { clsx, type ClassValue } from 'clsx';
import { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const buttonVariants = cva(
  'inline-flex items-center justify-center text-xs font-medium uppercase tracking-wider transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'bg-charcoal text-ivory hover:bg-[#2E2A24] px-4 py-2.5',
        gold: 'bg-champagne text-charcoal hover:bg-[#b59457] px-4 py-2.5',
        outline: 'border border-borderWarm bg-white text-charcoal hover:border-charcoal px-4 py-2.5',
        ghost: 'text-charcoal hover:bg-beige/50 px-3 py-2',
        danger: 'bg-red-700 text-white hover:bg-red-800 px-4 py-2.5',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant }), className)} {...props} />;
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('bg-white border border-borderWarm p-5', className)}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = 'neutral',
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: 'neutral' | 'gold' | 'success' | 'warning' | 'danger';
}) {
  const tones = {
    neutral: 'bg-beige/70 text-charcoal border-borderWarm',
    gold: 'bg-champagne/25 text-charcoal border-champagne',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-red-50 text-red-800 border-red-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full border border-borderWarm bg-white px-3 py-2 text-sm focus:outline-none focus:border-champagne',
        className,
      )}
      {...props}
    />
  );
}
