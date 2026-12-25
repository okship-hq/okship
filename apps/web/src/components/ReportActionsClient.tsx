'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { trackUserAction } from './TelemetryBeacon';

export function ReportActionsClient(props: {
  domain: string;
  targetUrl: string;
  fixPrompt: string;
  badgeMarkdown: string;
  shareTweet: string;
  autoAuditOnMount?: boolean;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState<string | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy = async (text: string, key: string) => {
    trackUserAction(`report_copy_${key}`, props.domain);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // ignore
    }
  };

  const runLiveAudit = async () => {
    setAuditing(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/audit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: props.targetUrl })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? `Audit failed (HTTP ${res.status})`);
        return;
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAuditing(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {props.fixPrompt && (
          <button
            type="button"
            onClick={() => copy(props.fixPrompt, 'fix')}
            className="rounded-xl bg-[#10b981] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
          >
            {copied === 'fix' ? 'Copied AI Fix Prompt!' : 'Copy AI Fix Prompt'}
          </button>
        )}
        <button
          type="button"
          onClick={() => copy(props.badgeMarkdown, 'badge')}
          className="rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2 font-mono-tabular text-xs text-white hover:border-[#10b981]"
        >
          {copied === 'badge' ? 'Copied README Badge!' : 'Copy README Badge'}
        </button>
        <button
          type="button"
          onClick={() => copy(props.shareTweet, 'tweet')}
          className="rounded-xl border border-[#232832] bg-[#0b0d10] px-4 py-2 font-mono-tabular text-xs text-[#d4d4d8] hover:border-[#10b981] hover:text-white"
        >
          {copied === 'tweet' ? 'Copied X Post!' : 'Copy X Post'}
        </button>
        <button
          type="button"
          disabled={auditing}
          onClick={runLiveAudit}
          className="rounded-xl border border-[#232832] bg-[#111419] px-4 py-2 font-mono-tabular text-xs text-[#98a1b0] hover:border-[#10b981] hover:text-white disabled:opacity-50"
        >
          {auditing ? 'Running 23 HTTP checks…' : props.autoAuditOnMount ? 'Run Live Audit Now' : 'Re-audit Live ↻'}
        </button>
      </div>
      {error && <p className="text-xs text-[#fca5a5]">{error}</p>}
    </div>
  );
}
