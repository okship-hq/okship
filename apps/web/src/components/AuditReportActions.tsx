'use client';

import { useState } from 'react';

export function AuditReportActions({
  id,
  shareUrl,
  fixPrompt
}: {
  id: string;
  shareUrl: string;
  fixPrompt: string;
}) {
  const [copied, setCopied] = useState<'prompt' | 'badge' | 'link' | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  const badgeMarkdown = `[![okship audit](https://okship.vyrakit.com/api/v1/badge/${id})](https://okship.vyrakit.com/audit/${id})`;

  const copy = async (text: string, key: 'prompt' | 'badge' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => copy(fixPrompt, 'prompt')}
          className="rounded-lg bg-[#10b981] px-3.5 py-2 text-xs font-semibold text-[#052e16] transition hover:bg-[#34d399]"
        >
          {copied === 'prompt' ? 'Copied AI Fix Prompt ✓' : 'Copy AI Fix Prompt'}
        </button>
        <button
          type="button"
          onClick={() => copy(badgeMarkdown, 'badge')}
          className="rounded-lg border border-[#2e3440] px-3.5 py-2 text-xs font-medium text-white transition hover:border-[#10b981]/60"
        >
          {copied === 'badge' ? 'Copied Badge ✓' : 'Copy README Badge'}
        </button>
        <button
          type="button"
          onClick={() => copy(shareUrl, 'link')}
          className="rounded-lg border border-[#2e3440] px-3.5 py-2 text-xs font-medium text-[#d4d4d8] transition hover:border-[#10b981]/60"
        >
          {copied === 'link' ? 'Copied Link ✓' : 'Copy Share Link'}
        </button>
        <button
          type="button"
          onClick={() => setShowPrompt((v) => !v)}
          className="rounded-lg border border-[#232832] px-3 py-2 font-mono-tabular text-xs text-[#98a1b0] hover:text-white"
        >
          {showPrompt ? 'Hide Prompt' : 'Preview Prompt'}
        </button>
      </div>
      {showPrompt && (
        <pre className="max-h-60 overflow-auto whitespace-pre-wrap rounded-xl border border-[#232832] bg-[#0b0d10] p-3 font-mono-tabular text-xs leading-relaxed text-[#d4d4d8]">
          {fixPrompt}
        </pre>
      )}
    </div>
  );
}
