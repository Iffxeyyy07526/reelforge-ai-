'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function LoginPage() {
  const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Login failed.');
      const next = new URLSearchParams(window.location.search).get('next') || '/'; router.replace(next.startsWith('/') && !next.startsWith('//') ? next : '/'); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : 'Login failed.'); } finally { setBusy(false); }
  }
  return <main className="min-h-screen flex items-center justify-center px-5"><form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-panel p-6"><p className="text-xs uppercase tracking-[.25em] text-muted">Private workspace</p><h1 className="mt-3 text-2xl font-bold">ReelForge AI</h1><p className="mt-2 text-sm text-muted">Enter your workspace access key to continue.</p><input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-6 w-full rounded-xl border border-line bg-ink p-3 text-sm" placeholder="Access key" required/><button disabled={busy || !password} className="mt-4 w-full rounded-xl bg-white px-4 py-3 font-bold text-black disabled:opacity-50">{busy ? 'Checking…' : 'Unlock workspace'}</button>{error && <p className="mt-3 text-sm text-red-300">{error}</p>}</form></main>;
}
