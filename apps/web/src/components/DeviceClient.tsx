'use client';

import { useState } from 'react';
import Link from 'next/link';

export function DeviceClient({ initialCode, signedInEmail }: { initialCode: string; signedInEmail: string | null }) {
  const [code, setCode] = useState(initialCode);
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  const approve = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch('/api/v1/device/approve', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user_code: code.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        setOk(false);
        setMsg(data.error ?? 'Failed to authorize device.');
      } else {
        setOk(true);
        setMsg(`Device "${data.name}" authorized. You can return to your CLI.`);
      }
    } catch (err) {
      setOk(false);
      setMsg((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (!signedInEmail) {
    return (
      <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 text-center">
        <p className="text-sm text-[#98a1b0]">Sign in to the Console first to authorize a CLI device.</p>
        <Link
          href="/console"
          className="mt-4 inline-block rounded-xl bg-[#10b981] px-5 py-2.5 text-sm font-semibold text-[#052e16]"
        >
          Open Console Sign-In
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={approve} className="space-y-4 rounded-2xl border border-[#232832] bg-[#111419] p-6">
      <div className="font-mono-tabular text-xs text-[#98a1b0]">Signed in as {signedInEmail}</div>
      <div>
        <label className="mb-1.5 block font-mono-tabular text-xs uppercase text-[#98a1b0]">
          Device User Code
        </label>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="QK7-M2P"
          required
          className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-3 text-center font-mono-tabular text-xl tracking-[0.2em] text-white focus:border-[#10b981] focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#052e16] hover:bg-[#34d399]"
      >
        {loading ? 'Authorizing…' : 'Authorize CLI Device'}
      </button>
      {msg && (
        <p className={`font-mono-tabular text-xs ${ok ? 'text-[#10b981]' : 'text-[#fca5a5]'}`}>{msg}</p>
      )}
    </form>
  );
}
