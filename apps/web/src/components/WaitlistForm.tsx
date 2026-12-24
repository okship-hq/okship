'use client';

import { useState } from 'react';

export function WaitlistForm() {
  const [email, setEmail] = useState('');
  const [useCase, setUseCase] = useState('');
  const [willPay, setWillPay] = useState<'yes' | 'maybe' | 'no' | ''>('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    try {
      const res = await fetch('/api/v1/waitlist', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email,
          use_case: useCase,
          will_pay: willPay || undefined,
          source: 'pricing'
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error ?? 'Could not join waitlist.');
      } else {
        setStatus('done');
        setMessage(`Added ${data.email} as a Founding Member candidate.`);
        setEmail('');
        setUseCase('');
        setWillPay('');
      }
    } catch (err) {
      setStatus('error');
      setMessage((err as Error).message);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@domain.com"
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
      />
      <input
        type="text"
        value={useCase}
        onChange={(e) => setUseCase(e.target.value)}
        placeholder="What would you ship or automate first? (optional)"
        className="w-full rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2.5 text-sm text-white placeholder-[#667085] focus:border-[#10b981] focus:outline-none"
      />
      <div className="rounded-xl border border-[#232832] bg-[#0b0d10] p-3">
        <div className="mb-2 text-xs text-[#98a1b0]">
          If Pro launched at <span className="font-mono-tabular text-white">$79 one-time</span> (with billing, email, blog &amp; auto-fix), would you buy it?
        </div>
        <div className="flex gap-2">
          {([['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setWillPay(val)}
              className={`flex-1 rounded-lg border px-3 py-1.5 text-xs transition ${
                willPay === val
                  ? 'border-[#10b981] bg-[#10b981]/15 font-medium text-[#10b981]'
                  : 'border-[#232832] text-[#98a1b0] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full rounded-xl bg-[#10b981] px-4 py-2.5 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399] disabled:opacity-60"
      >
        {status === 'loading' ? 'Joining…' : 'Reserve Founding Member Spot'}
      </button>
      {message && (
        <p className={`font-mono-tabular text-xs ${status === 'done' ? 'text-[#10b981]' : 'text-[#fca5a5]'}`}>
          {message}
        </p>
      )}
    </form>
  );
}
