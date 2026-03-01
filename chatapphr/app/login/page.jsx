'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PrivacyModal from '@/components/PrivacyModal';

export default function LoginPage() {
  const router = useRouter();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [termsState, setTermsState] = useState({
    open: false,
    token: ''
  });

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Login failed.');
        return;
      }

      if (data.requiresTermsAgreement && data.agreementToken) {
        setTermsState({ open: true, token: data.agreementToken });
        return;
      }

      if (data.role === 'admin') {
        router.replace('/admin');
        return;
      }

      if (data.role === 'chanakya') {
        router.replace('/chanakya');
        return;
      }

      router.replace('/chat');
    } catch {
      setError('Unable to connect. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAgreeTerms() {
    if (!termsState.token) {
      setError('Agreement session expired. Please log in again.');
      setTermsState({ open: false, token: '' });
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/agree', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ agreementToken: termsState.token })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Could not complete terms agreement.');
        return;
      }

      router.replace('/chat');
    } catch {
      setError('Could not complete terms agreement.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
        <h1 className="text-center text-3xl font-bold text-ink">Chanakya</h1>
        <p className="mt-1 text-center text-sm text-ink/65">Your HR Companion</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink/80">User ID</span>
            <input
              type="text"
              required
              autoComplete="username"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink outline-none ring-accent/30 focus:border-accent focus:ring"
              placeholder="Enter your ID"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-ink/80">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink outline-none ring-accent/30 focus:border-accent focus:ring"
              placeholder="Enter your password"
            />
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#007ab8] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>

      {termsState.open ? <PrivacyModal onAgree={handleAgreeTerms} loading={loading} /> : null}
    </main>
  );
}
