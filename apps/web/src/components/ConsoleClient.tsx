'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { StoredDevice, StoredGate, StoredReceipt, StoredUser } from '@/lib/store';

type SafeDevice = Omit<StoredDevice, 'token_hash'>;

export function ConsoleClient({
  initialUser,
  initialGates,
  initialDevices,
  initialReceipts,
  githubOAuthEnabled = false,
  googleOAuthEnabled = false,
  emailBetaEnabled = true
}: {
  initialUser: StoredUser | null;
  initialGates: StoredGate[];
  initialDevices: SafeDevice[];
  initialReceipts: StoredReceipt[];
  githubOAuthEnabled?: boolean;
  googleOAuthEnabled?: boolean;
  emailBetaEnabled?: boolean;
}) {
  const [user, setUser] = useState(initialUser);
  const [tab, setTab] = useState<'approvals' | 'devices' | 'receipts'>('approvals');
  const [email, setEmail] = useState('');
  const [devices, setDevices] = useState(initialDevices);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    const res = await fetch('/api/v1/auth/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error ?? 'Sign-in failed.');
      setLoading(false);
      return;
    }
    setUser(data.user);
    window.location.reload();
  };

  const signOut = async () => {
    await fetch('/api/v1/auth/session', { method: 'DELETE' });
    window.location.reload();
  };

  const revoke = async (id: string) => {
    const res = await fetch(`/api/v1/devices/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setDevices((prev) =>
        prev.map((d) => (d.id === id ? { ...d, revoked_at: new Date().toISOString() } : d))
      );
    }
  };

  const startSocial = async (provider: 'github' | 'google') => {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch('/api/auth/sign-in/social', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider, callbackURL: '/console' })
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string; error?: string };
      if (!res.ok || !data.url) {
        setErr(data.message ?? data.error ?? `${provider} sign-in unavailable.`);
        setLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch (e) {
      setErr((e as Error).message);
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#232832] bg-[#111419] p-6">
        <h2 className="text-lg font-semibold text-white">Human Control Room</h2>
        <p className="mt-1 text-sm text-[#98a1b0]">
          Review approval gates, link CLI devices, and inspect immutable receipts.
        </p>

        {(githubOAuthEnabled || googleOAuthEnabled) && (
          <div className="mt-5 space-y-2.5">
            {githubOAuthEnabled && (
              <button
                type="button"
                disabled={loading}
                onClick={() => startSocial('github')}
                className="w-full rounded-xl bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#0b0d10] transition hover:bg-[#e4e4e7] disabled:opacity-60"
              >
                Continue with GitHub
              </button>
            )}
            {googleOAuthEnabled && (
              <button
                type="button"
                disabled={loading}
                onClick={() => startSocial('google')}
                className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-center text-sm font-medium text-white transition hover:border-[#10b981] disabled:opacity-60"
              >
                Continue with Google
              </button>
            )}
          </div>
        )}

        {emailBetaEnabled && (
          <form onSubmit={signIn} className="mt-5 space-y-3 border-t border-[#232832] pt-4">
            <div className="font-mono-tabular text-[11px] uppercase text-[#667085]">
              Local / Beta Session
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#052e16]"
            >
              {loading ? 'Signing in…' : 'Enter Console'}
            </button>
            {err && <p className="font-mono-tabular text-xs text-[#fca5a5]">{err}</p>}
          </form>
        )}

        {!githubOAuthEnabled && !googleOAuthEnabled && !emailBetaEnabled && (
          <p className="mt-4 font-mono-tabular text-xs text-[#f59e0b]">
            OAuth is not configured on this deployment yet.
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#232832] pb-4">
        <div className="flex gap-2">
          {(['approvals', 'devices', 'receipts'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-lg px-3 py-1.5 text-sm capitalize transition ${
                tab === t ? 'bg-[#161b22] font-medium text-white' : 'text-[#98a1b0] hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 font-mono-tabular text-xs text-[#98a1b0]">
          <span>{user.email}</span>
          <button type="button" onClick={signOut} className="rounded border border-[#232832] px-2.5 py-1 hover:text-white">
            Sign out
          </button>
        </div>
      </div>

      {tab === 'approvals' && (
        <div className="space-y-2.5">
          {initialGates.length === 0 ? (
            <div className="rounded-xl border border-[#232832] bg-[#111419] p-6 text-sm text-[#98a1b0]">
              No cloud gates yet. Local CLI gates run on <code className="font-mono-tabular text-white">127.0.0.1</code> by default without needing an account.
            </div>
          ) : (
            initialGates.map((g) => (
              <Link
                key={g.id}
                href={`/approve/${g.id}`}
                className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#111419] p-4 hover:border-[#10b981]/40"
              >
                <div>
                  <div className="text-sm font-medium text-white">{g.title}</div>
                  <div className="mt-0.5 font-mono-tabular text-xs text-[#98a1b0]">
                    {g.type} · {g.provider} · {g.risk} risk
                  </div>
                </div>
                <span className={`font-mono-tabular text-xs uppercase ${g.status === 'pending' ? 'text-[#f59e0b]' : g.status === 'approved' ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
                  {g.status}
                </span>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === 'devices' && (
        <div className="space-y-2.5">
          <div className="mb-3 flex justify-end">
            <Link href="/device" className="rounded-lg border border-[#232832] bg-[#111419] px-3 py-1.5 text-xs text-[#10b981]">
              + Authorize CLI device
            </Link>
          </div>
          {devices.length === 0 ? (
            <div className="rounded-xl border border-[#232832] bg-[#111419] p-6 text-sm text-[#98a1b0]">
              No CLI devices linked yet. Run <code className="font-mono-tabular text-white">okship login</code> to connect one.
            </div>
          ) : (
            devices.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#111419] p-4">
                <div>
                  <div className="text-sm font-medium text-white">{d.name}</div>
                  <div className="mt-0.5 font-mono-tabular text-xs text-[#98a1b0]">
                    {d.id} · last seen {new Date(d.last_seen_at).toLocaleString()}
                  </div>
                </div>
                {d.revoked_at ? (
                  <span className="font-mono-tabular text-xs text-[#ef4444]">revoked</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => revoke(d.id)}
                    className="rounded-lg border border-[#ef4444]/40 px-3 py-1 text-xs text-[#fca5a5] hover:bg-[#ef4444]/10"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'receipts' && (
        <div className="space-y-2">
          {initialReceipts.length === 0 ? (
            <div className="rounded-xl border border-[#232832] bg-[#111419] p-6 text-sm text-[#98a1b0]">
              No receipts recorded yet.
            </div>
          ) : (
            initialReceipts.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#232832] bg-[#111419] p-4 font-mono-tabular text-xs">
                <div>
                  <span className="text-[#10b981]">{r.event_type}</span>
                  <span className="ml-3 text-[#e4e4e7]">{r.summary}</span>
                </div>
                <span className="text-[#667085]">{new Date(r.created_at).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
