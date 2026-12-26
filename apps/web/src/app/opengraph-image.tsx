import { ImageResponse } from 'next/og';

export const alt = 'okship — Does AI recommend your product? Or your competitors?';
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
              color: '#10b981',
              border: '1px solid #10b981',
              borderRadius: 999,
              padding: '4px 14px',
              marginLeft: 8
            }}
          >
            AI Search Visibility Radar · Free Beta
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.06, letterSpacing: '-0.03em' }}>
            Does AI recommend your product?
          </div>
          <div style={{ fontSize: 58, fontWeight: 600, lineHeight: 1.06, color: '#98a1b0', letterSpacing: '-0.03em' }}>
            Or your competitors?
          </div>
          <div style={{ fontSize: 25, color: '#98a1b0', marginTop: 8 }}>
            Live AI Recommendations · HN / GitHub / Wikidata Citations · 23 Launch Checks · 1-Click Cursor Fixes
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
          <span style={{ color: '#fcd34d' }}>● LIVE COMPETITOR RADAR</span>
          <span style={{ color: '#10b981' }}>→ okship.vyrakit.com</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
