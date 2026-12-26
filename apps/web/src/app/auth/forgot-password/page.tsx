'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/DesignPrimitives';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.forgotPassword(email);
      if (res.devResetToken) {
        setToken(res.devResetToken);
      }
      setMessage('Recovery token issued. Enter your new password below.');
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process recovery');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.resetPassword(token, newPassword);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-borderWarm rounded-[4px] p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs uppercase tracking-[0.22em] text-champagne">Aziyah Boutique</p>
          <h1 className="font-serif text-3xl text-charcoal">Account Recovery</h1>
        </div>

        {step === 'request' && (
          <form onSubmit={handleRequest} className="space-y-4">
            <p className="text-xs text-muted">
              Enter your registered email address to receive a secure password reset token.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-borderWarm rounded-[3px] px-3 py-2.5 text-sm"
            />
            {error && <p className="text-xs text-red-700">{error}</p>}
            <Button type="submit" loading={loading} className="w-full">
              Request Reset Token
            </Button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            {message && <p className="text-xs text-champagne">{message}</p>}
            <div>
              <label className="block text-xs uppercase text-muted mb-1">Reset Token</label>
              <input
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full border border-borderWarm rounded-[3px] px-3 py-2.5 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs uppercase text-muted mb-1">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-borderWarm rounded-[3px] px-3 py-2.5 text-sm"
              />
            </div>
            {error && <p className="text-xs text-red-700">{error}</p>}
            <Button type="submit" loading={loading} className="w-full">
              Update Password
            </Button>
          </form>
        )}

        {step === 'done' && (
          <div className="text-center space-y-4">
            <p className="text-sm text-emerald-800">
              Your password has been updated cleanly.
            </p>
            <Link href="/auth/login" className="btn-primary w-full text-center">
              Return to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
