'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useState } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';
  const queryClient = useQueryClient();
  const { setAuth } = useAppStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(email, password);
      setAuth(res.user, res.tokens.accessToken, res.tokens.refreshToken);
      await api.mergeGuestCart().catch(() => undefined);
      await queryClient.invalidateQueries();
      router.push(redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-borderWarm p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.22em] text-champagne">Aziyah Boutique</p>
          <h1 className="font-serif text-3xl text-charcoal">Patron Sign In</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-borderWarm px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-borderWarm px-3 py-2.5 text-sm"
            />
          </div>

          {error && <p className="text-xs text-red-700 bg-red-50 p-2.5">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Signing In...' : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => {
              setEmail('customer@aziyahboutique.com');
              setPassword('Customer@12345');
            }}
            className="btn-outline w-full text-xs"
          >
            Fill Demo Customer Credentials
          </button>
        </form>

        <div className="text-center text-xs text-muted space-y-2">
          <p>
            <Link href="/auth/forgot-password" className="text-charcoal underline hover:text-champagne">
              Forgot Password?
            </Link>
          </p>
          <p>
            New to Aziyah Boutique?{' '}
            <Link href="/auth/register" className="text-charcoal underline hover:text-champagne">
              Create an Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
