import { ImageResponse } from 'next/og';

export const alt = 'okship — AI Runs. Humans Approve.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0b0d10',
          color: '#f4f4f5',
          padding: '64px 72px',
          fontFamily: 'system-ui, sans-serif'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 28, fontWeight: 600 }}>
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              backgroundColor: '#10b981'
            }}
          />
          <span>okship</span>
          <span
            style={{
              fontSize: 18,
              color: '#98a1b0',
              border: '1px solid #232832',
              borderRadius: 999,
              padding: '4px 14px',
              marginLeft: 8
            }}
          >
            free beta · io.github.okship-hq/okship
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.03em' }}>
            AI runs the launch.
          </div>
          <div style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.05, color: '#98a1b0', letterSpacing: '-0.03em' }}>
            You just press approve.
          </div>
          <div style={{ fontSize: 26, color: '#98a1b0', marginTop: 8 }}>
            CLI · stdio &amp; remote MCP · SKILL.md · Human gates · Zero secrets in chat
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #232832',
            paddingTop: 24,
            fontSize: 22,
            fontFamily: 'monospace'
          }}
        >
          <span style={{ color: '#f59e0b' }}>● EXIT 22 · NEEDS_HUMAN</span>
          <span style={{ color: '#10b981' }}>→ APPROVED · AUDIT 100/100</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
