'use client'

import dynamic from 'next/dynamic'

// Leaflet must be loaded client-side only (no SSR)
const MapComponent = dynamic(() => import('@/components/RiskMap'), {
  ssr: false,
  loading: () => (
    <div style={{
      height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg2)', borderRadius: 'var(--radius)',
      color: 'var(--text3)', flexDirection: 'column', gap: 12,
    }}>
      <span style={{ fontSize: 32 }}>🗺</span>
      <span>Loading map...</span>
    </div>
  ),
})

export default function MapPage() {
  return (
    <div className="tab-content active" style={{ height: 'calc(100vh - 180px)', padding: 16 }}>
      <div className="page-header" style={{ marginBottom: 12 }}>
        <h2 className="page-title">🗺 Risk Intelligence Map</h2>
        <p className="page-subtitle">Cloudburst hotspots and historical risk zones in Himachal Pradesh</p>
      </div>
      <div style={{ height: 'calc(100% - 60px)', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
        <MapComponent />
      </div>
    </div>
  )
}
