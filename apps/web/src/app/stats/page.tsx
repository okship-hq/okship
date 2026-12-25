import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { getTelemetrySummary } from '@/lib/store';
import { LEADERBOARD_ENTRIES } from '@/lib/leaderboard-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Open Metrics & Live Usage — okship',
  description:
    'Real-time privacy-safe open metrics for okship: unique visitors, remote MCP agent calls, live URL audits, AI Markdown fetches, and top referrers.',
  alternates: { canonical: 'https://okship.vyrakit.com/stats' }
};

function stagePill(stage: 1 | 2 | 3 | 4, actorType: string) {
  if (actorType === 'directory_probe') {
    return (
      <span className="rounded-full border border-[#3f4654] bg-[#1a1f29] px-2 py-0.5 font-mono-tabular text-[11px] text-[#98a1b0]">
        Bot · Probe
      </span>
    );
  }
  if (stage === 4) {
    return (
      <span className="rounded-full border border-[#10b981]/60 bg-[#10b981]/20 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#6ee7b7]">
        L4 · Deep Usage
      </span>
    );
  }
  if (stage === 3) {
    return (
      <span className="rounded-full border border-[#38bdf8]/50 bg-[#38bdf8]/15 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#7dd3fc]">
        L3 · CLI / Codegen
      </span>
    );
  }
  if (stage === 2) {
    return (
      <span className="rounded-full border border-[#f59e0b]/50 bg-[#f59e0b]/15 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#fcd34d]">
        L2 · Active Trial
      </span>
    );
  }
  return (
    <span className="rounded-full border border-[#232832] bg-[#0b0d10] px-2 py-0.5 font-mono-tabular text-[11px] text-[#98a1b0]">
      L1 · Browse Only
    </span>
  );
}

export default async function StatsPage() {
  const stats = await getTelemetrySummary();
  const totalInteractions =
    stats.totals.pageview +
    stats.totals.mcp +
    stats.totals.audit +
    stats.totals.markdown +
    stats.totals.badge +
    stats.totals.cli;

  return (
    <div className="min-h-screen bg-[#0b0d10] console-grid">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#232832] bg-[#111419] px-3 py-1 font-mono-tabular text-xs text-[#10b981]">
              ● OPEN STARTUP METRICS · Zero Cookies · Privacy-Safe HyperLogLog ({stats.backend})
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Live Traffic &amp; Agent Telemetry
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#98a1b0]">
              Real-time anonymous counters across web visitors, remote MCP agents (<code className="font-mono-tabular text-white">/mcp</code>), deterministic launch audits, and AI Markdown/Skill fetches. Raw IPs are never stored.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/stats"
              className="rounded-xl border border-[#232832] bg-[#111419] px-4 py-2 font-mono-tabular text-xs text-white hover:border-[#10b981]"
            >
              Refresh Live Data ↻
            </a>
            <a
              href="/api/v1/stats"
              className="rounded-xl bg-[#10b981] px-4 py-2 font-mono-tabular text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
            >
              JSON API (/api/v1/stats)
            </a>
          </div>
        </div>

        {/* Primary KPI Grid */}
        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#10b981]/50 bg-[#111419] p-5">
            <div className="text-xs text-[#98a1b0]">Real Completed Flows (Bots Excluded)</div>
            <div className="mt-1 font-mono-tabular text-3xl font-semibold text-white">
              {stats.lifecycle.real_completed_flows.toLocaleString()}
              <span className="text-base font-normal text-[#667085]"> / {stats.lifecycle.completion_goal}</span>
            </div>
            <div className="mt-1 font-mono-tabular text-xs text-[#6ee7b7]">
              {stats.lifecycle.real_actors_total} real visitors · {stats.lifecycle.directory_probes} bots excluded
            </div>
          </div>

          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <div className="text-xs text-[#98a1b0]">Total Unique Visitors &amp; Agents</div>
            <div className="mt-1 font-mono-tabular text-3xl font-semibold text-white">
              {stats.unique_visitors_all.toLocaleString()}
            </div>
            <div className="mt-1 font-mono-tabular text-xs text-[#667085]">
              Today: {stats.unique_visitors_today.toLocaleString()} · {stats.totals.pageview} views · {totalInteractions} events
            </div>
          </div>

          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <div className="text-xs text-[#98a1b0]">Remote MCP &amp; AI Doc Reads</div>
            <div className="mt-1 font-mono-tabular text-3xl font-semibold text-white">
              {(stats.totals.mcp + stats.totals.markdown).toLocaleString()}
            </div>
            <div className="mt-1 font-mono-tabular text-xs text-[#667085]">
              {stats.totals.mcp} MCP calls ({stats.unique_mcp_agents} unique agents) · {stats.totals.markdown} MD reads
            </div>
          </div>

          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-5">
            <div className="text-xs text-[#98a1b0]">Audits &amp; Indexed Sites</div>
            <div className="mt-1 font-mono-tabular text-3xl font-semibold text-white">
              {(stats.totals.audit + LEADERBOARD_ENTRIES.length).toLocaleString()}
            </div>
            <div className="mt-1 font-mono-tabular text-xs text-[#667085]">
              {LEADERBOARD_ENTRIES.length} indexed sites · {stats.totals.audit}{' '}
              {stats.totals.audit === 1 ? 'live audit' : 'live audits'} · {stats.totals.badge}{' '}
              {stats.totals.badge === 1 ? 'badge hit' : 'badge hits'}
            </div>
          </div>
        </section>

        {/* 4-Stage User & Agent Lifecycle Funnel */}
        <section className="mt-6 rounded-2xl border border-[#10b981]/35 bg-[#111419] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono-tabular text-xs text-[#10b981]">
                ● USER &amp; AGENT LIFECYCLE FUNNEL · BOTS SEPARATED FROM REAL USAGE
              </div>
              <h2 className="mt-1 text-lg font-semibold text-white">
                Are visitors &amp; agents just looking, or deeply building?
              </h2>
            </div>
            <div className="rounded-xl border border-[#232832] bg-[#0b0d10] px-3 py-1.5 font-mono-tabular text-xs text-[#98a1b0]">
              Automated Directory Probes (excluded from funnel):{' '}
              <strong className="text-white">{stats.lifecycle.directory_probes}</strong>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#232832] bg-[#0b0d10] p-4">
              <div className="font-mono-tabular text-[11px] text-[#98a1b0]">L1 · Browse Only</div>
              <div className="mt-1 font-mono-tabular text-2xl font-semibold text-white">
                {stats.lifecycle.stage_1_browse_only}
              </div>
              <div className="mt-1 text-[11px] text-[#667085]">
                Viewed pages or read /SKILL.md without copying a command or running a tool yet
              </div>
            </div>

            <div className="rounded-xl border border-[#f59e0b]/35 bg-[#0b0d10] p-4">
              <div className="font-mono-tabular text-[11px] text-[#fcd34d]">L2 · Active Trial &amp; Intent</div>
              <div className="mt-1 font-mono-tabular text-2xl font-semibold text-white">
                {stats.lifecycle.stage_2_active_trial}
              </div>
              <div className="mt-1 text-[11px] text-[#667085]">
                Copied npx/prompt, opened live showcase, interacted with /demo, or ran a live URL audit
              </div>
            </div>

            <div className="rounded-xl border border-[#38bdf8]/40 bg-[#0b0d10] p-4">
              <div className="font-mono-tabular text-[11px] text-[#7dd3fc]">L3 · CLI &amp; Codegen</div>
              <div className="mt-1 font-mono-tabular text-2xl font-semibold text-white">
                {stats.lifecycle.stage_3_scaffold_or_cli}
              </div>
              <div className="mt-1 text-[11px] text-[#667085]">
                Executed npx okship-hq/cli (init/add/doctor/audit/mcp) or generate_launch_files
              </div>
            </div>

            <div className="rounded-xl border border-[#10b981]/50 bg-[#0b0d10] p-4">
              <div className="font-mono-tabular text-[11px] text-[#6ee7b7]">L4 · Deep Multi-Step &amp; Deploy</div>
              <div className="mt-1 font-mono-tabular text-2xl font-semibold text-white">
                {stats.lifecycle.stage_4_deep_multi_step}
              </div>
              <div className="mt-1 text-[11px] text-[#667085]">
                Completed 3+ active steps, ran deploy/connect/db/billing, or triggered a human gate
              </div>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto border-t border-[#1d222c] pt-4">
            <div className="mb-2 flex items-center justify-between font-mono-tabular text-xs">
              <span className="font-semibold text-white">
                Real User &amp; Coding Agent Workflows ({stats.lifecycle.real_actors_total} real · bots excluded)
              </span>
              <span className="text-[#6ee7b7]">
                Active L2+ Users: {stats.lifecycle.reached_stage_2_plus} · CLI/Codegen L3+: {stats.lifecycle.reached_stage_3_plus}
              </span>
            </div>
            {stats.lifecycle.real_actors.length === 0 ? (
              <p className="py-3 text-xs text-[#667085]">Waiting for real human or coding agent sessions…</p>
            ) : (
              <table className="w-full text-left font-mono-tabular text-xs">
                <thead className="border-b border-[#1d222c] text-[11px] text-[#667085]">
                  <tr>
                    <th className="py-2 pr-3">User / Agent</th>
                    <th className="py-2 pr-3">Environment</th>
                    <th className="py-2 pr-3">Source</th>
                    <th className="py-2 pr-3">Stage</th>
                    <th className="py-2 pr-3">Actions</th>
                    <th className="py-2">Real Usage Flow (Chronological)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1d222c] text-[#d4d4d8]">
                  {stats.lifecycle.real_actors.map((a) => (
                    <tr key={a.actor_id}>
                      <td className="py-2 pr-3 text-[#6ee7b7]">{a.actor_id}</td>
                      <td className="max-w-[180px] truncate py-2 pr-3 text-white" title={a.label}>
                        {a.label}
                      </td>
                      <td className="py-2 pr-3 text-[#98a1b0]">{a.source || 'direct'}</td>
                      <td className="py-2 pr-3">{stagePill(a.max_stage, a.actor_type)}</td>
                      <td className="py-2 pr-3 text-[#98a1b0]">
                        {a.real_actions} active / {a.total_events} {a.total_events === 1 ? 'hit' : 'hits'}
                      </td>
                      <td className="py-2 text-[11px] text-[#e4e4e7]">
                        {a.journey.join(' → ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {stats.lifecycle.probe_actors.length > 0 && (
            <details className="mt-4 border-t border-[#1d222c] pt-3">
              <summary className="cursor-pointer font-mono-tabular text-xs text-[#667085] hover:text-[#98a1b0]">
                Show Automated Directory &amp; Registry Probes ({stats.lifecycle.directory_probes} bots separated from user metrics)
              </summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left font-mono-tabular text-xs">
                  <tbody className="divide-y divide-[#1d222c] text-[#98a1b0]">
                    {stats.lifecycle.probe_actors.map((a) => (
                      <tr key={a.actor_id}>
                        <td className="py-1.5 pr-3 text-[#667085]">{a.actor_id}</td>
                        <td className="max-w-[240px] truncate py-1.5 pr-3">{a.label}</td>
                        <td className="py-1.5 pr-3">{stagePill(a.max_stage, a.actor_type)}</td>
                        <td className="py-1.5 text-[11px] text-[#667085]">{a.journey.join(' → ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </section>

        {/* Top Referrers & Top Pages */}
        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Top Traffic Sources (Referrers)</h2>
              <span className="font-mono-tabular text-xs text-[#667085]">Live HTTP Referer</span>
            </div>
            {stats.top_referers.length === 0 ? (
              <p className="mt-4 text-xs text-[#667085]">Collecting live referrer events…</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#1d222c] text-sm">
                {stats.top_referers.map((item) => (
                  <li key={item.key} className="flex items-center justify-between py-2.5">
                    <span className="font-mono-tabular text-xs text-[#d4d4d8]">{item.key}</span>
                    <span className="font-mono-tabular text-xs font-semibold text-[#10b981]">
                      {item.count.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Top Pages &amp; Agent Endpoints</h2>
              <span className="font-mono-tabular text-xs text-[#667085]">Path Breakdown</span>
            </div>
            {stats.top_paths.length === 0 ? (
              <p className="mt-4 text-xs text-[#667085]">Collecting route hits…</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#1d222c] text-sm">
                {stats.top_paths.map((item) => (
                  <li key={item.key} className="flex items-center justify-between py-2.5">
                    <span className="font-mono-tabular text-xs text-[#d4d4d8]">{item.key}</span>
                    <span className="font-mono-tabular text-xs font-semibold text-white">
                      {item.count.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Live MCP Agent Identity Feed */}
        <section className="mt-6 grid gap-4 md:grid-cols-12">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 md:col-span-5">
            <h2 className="text-base font-semibold text-white">Connected MCP Agent Identities</h2>
            <p className="mt-1 text-xs text-[#667085]">
              Parsed from MCP <code className="font-mono-tabular text-[#d4d4d8]">clientInfo.name</code> &amp; <code className="font-mono-tabular text-[#d4d4d8]">User-Agent</code>
            </p>
            {stats.mcp_clients.length === 0 ? (
              <p className="mt-4 text-xs text-[#667085]">Waiting for next MCP handshake…</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#1d222c]">
                {stats.mcp_clients.map((c) => (
                  <li key={c.key} className="flex items-center justify-between gap-2 py-2 font-mono-tabular text-xs">
                    <span className="truncate text-[#d4d4d8]">{c.key}</span>
                    <span className="shrink-0 text-[#10b981]">{c.count.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 md:col-span-7">
            <h2 className="text-base font-semibold text-white">Recent Live MCP Agent Activity (Last 20)</h2>
            {stats.mcp_recent.length === 0 ? (
              <p className="mt-3 text-xs text-[#667085]">
                Live feed records <code className="font-mono-tabular text-white">clientInfo</code>, <code className="font-mono-tabular text-white">User-Agent</code>, and RPC method on every <code className="font-mono-tabular text-white">/mcp</code> call (zero raw IPs stored).
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left font-mono-tabular text-xs">
                  <thead className="border-b border-[#1d222c] text-[11px] text-[#667085]">
                    <tr>
                      <th className="py-2 pr-3">Time (UTC)</th>
                      <th className="py-2 pr-3">Agent</th>
                      <th className="py-2 pr-3">Client / UA</th>
                      <th className="py-2">Method / Tool</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1d222c] text-[#d4d4d8]">
                    {stats.mcp_recent.map((ev, i) => (
                      <tr key={`${ev.ts}-${i}`}>
                        <td className="py-2 pr-3 text-[#667085]">{ev.ts.slice(11, 19)}</td>
                        <td className="py-2 pr-3 text-[#6ee7b7]">{ev.agent_id}</td>
                        <td className="max-w-[220px] truncate py-2 pr-3 text-white" title={ev.ua}>
                          {ev.client}
                        </td>
                        <td className="py-2 text-[#10b981]">{ev.tool}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* MCP Tool Calls & Live Showcase Proof */}
        <section className="mt-6 grid gap-4 md:grid-cols-12">
          <div className="rounded-2xl border border-[#232832] bg-[#111419] p-6 md:col-span-5">
            <h2 className="text-base font-semibold text-white">Remote MCP Tool Invocations</h2>
            {stats.mcp_tools.length === 0 ? (
              <p className="mt-3 text-xs text-[#667085]">
                Connect any MCP client to <code className="font-mono-tabular text-white">https://okship.vyrakit.com/mcp</code> to invoke <code className="font-mono-tabular text-white">audit_url</code>, <code className="font-mono-tabular text-white">compare_urls</code>, or <code className="font-mono-tabular text-white">generate_launch_files</code>.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#1d222c]">
                {stats.mcp_tools.map((t) => (
                  <li key={t.key} className="flex items-center justify-between py-2 font-mono-tabular text-xs">
                    <span className="text-[#d4d4d8]">{t.key}</span>
                    <span className="text-[#10b981]">{t.count.toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#10b981]/40 bg-[#111419] p-6 md:col-span-7">
            <div>
              <div className="font-mono-tabular text-xs text-[#10b981]">LIVE DOGFOODED PROOF · 100/100 GRADE A</div>
              <h2 className="mt-2 text-lg font-semibold text-white">
                Inspect a real Next.js 16 AI SaaS generated in 1 command
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#98a1b0]">
                We ran <code className="font-mono-tabular text-white">npx okship-hq/cli init shippulse-ai --stack ai-saas</code> and deployed it directly to Vercel with Better Auth, OpenRouter streaming AI, atomic credits, and 25/25 AI discoverability.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <a
                href="https://okship-showcase.vercel.app"
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-[#10b981] px-4 py-2 text-xs font-semibold text-[#052e16] hover:bg-[#34d399]"
              >
                Open Live Generated App ↗
              </a>
              <a
                href="https://github.com/okship-hq/showcase"
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-[#232832] px-4 py-2 text-xs text-white hover:border-[#10b981]"
              >
                Inspect Generated Repo ↗
              </a>
              <Link
                href="/leaderboard"
                className="rounded-xl border border-[#232832] px-4 py-2 text-xs text-[#98a1b0] hover:text-white"
              >
                View Benchmark Index →
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
