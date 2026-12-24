'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { StoredGate } from '@/lib/store';

export function ApproveClient({
  initialGate,
  signedIn
}: {
  initialGate: StoredGate;
  signedIn: boolean;
}) {
  const [gate, setGate] = useState(initialGate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decide = async (decision: 'approved' | 'denied') => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/gates/${encodeURIComponent(gate.id)}/decision`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ decision })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to record decision.');
      } else {
        setGate(data as StoredGate);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const pending = gate.status === 'pending';

  return (
    <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 shadow-2xl shadow-black/40">
      <div className="mb-4 flex items-center justify-between font-mono-tabular text-xs">
        <span
          className={
            gate.status === 'pending'
              ? 'text-[#f59e0b]'
              : gate.status === 'approved'
                ? 'text-[#10b981]'
                : 'text-[#ef4444]'
          }
        >
          ● {gate.status.toUpperCase()}
        </span>
        <span className="rounded-full border border-[#2e3440] px-2 py-0.5 uppercase text-[#d4d4d8]">
          {gate.risk} risk
        </span>
      </div>

      <h1 className="text-xl font-semibold text-white">{gate.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#98a1b0]">{gate.reason}</p>

      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#232832] bg-[#0b0d10] p-3.5 font-mono-tabular text-xs">
        <div>
          <dt className="text-[#667085]">type</dt>
          <dd className="mt-0.5 text-white">{gate.type}</dd>
        </div>
        <div>
          <dt className="text-[#667085]">provider</dt>
          <dd className="mt-0.5 text-white">{gate.provider}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[#667085]">gate id</dt>
          <dd className="mt-0.5 break-all text-white">{gate.id}</dd>
        </div>
      </dl>

      {error && (
        <div className="mt-4 rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 p-3 font-mono-tabular text-xs text-[#fca5a5]">
          {error}
        </div>
      )}

      {pending ? (
        signedIn ? (
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={() => decide('approved')}
              className="flex-1 rounded-xl bg-[#10b981] px-4 py-3 text-sm font-semibold text-[#052e16] hover:bg-[#34d399]"
            >
              Approve &amp; Continue
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => decide('denied')}
              className="rounded-xl border border-[#2e3440] px-5 py-3 text-sm text-[#d4d4d8] hover:border-[#ef4444]/60 hover:text-white"
            >
              Deny
            </button>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/10 p-4 text-center">
            <p className="text-xs text-[#fbbf24]">Sign in on the Console to approve this gate.</p>
            <Link
              href="/console"
              className="mt-3 inline-block rounded-lg bg-[#f59e0b] px-4 py-2 text-xs font-semibold text-[#0b0d10]"
            >
              Sign In
            </Link>
          </div>
        )
      ) : (
        <p className="mt-6 text-center text-sm text-[#98a1b0]">
          Decision recorded. You can close this page and return to your AI agent.
        </p>
      )}
    </div>
  );
}
