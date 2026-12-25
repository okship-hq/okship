import Link from 'next/link';

export function SiteHeader({ right }: { right?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#232832] bg-[#0b0d10]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-mono-tabular text-sm font-semibold tracking-tight text-white">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#10b981]/15 text-[11px] text-[#10b981] ring-1 ring-[#10b981]/40">
              ●
            </span>
            <span>okship</span>
            <span className="rounded-full border border-[#232832] bg-[#111419] px-2 py-0.5 text-[10px] font-normal text-[#98a1b0]">
              beta
            </span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-[#98a1b0] md:flex">
            <Link href="/leaderboard" className="transition hover:text-white">Leaderboard</Link>
            <Link href="/demo" className="transition hover:text-white">Live Demo</Link>
            <Link href="/audit" className="transition hover:text-white">Free Audit</Link>
            <Link href="/docs" className="transition hover:text-white">Docs</Link>
            <Link href="/pricing" className="transition hover:text-white">Pricing</Link>
            <Link href="/stats" className="transition hover:text-white">Stats</Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {right}
        </div>
      </div>
    </header>
  );
}
