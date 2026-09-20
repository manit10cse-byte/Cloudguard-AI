export default function HistoricalPage() {
  return (
    <div className="tab-content active">
      <div className="page-header">
        <h2 className="page-title">📈 Historical Analytics</h2>
        <p className="page-subtitle">
          Historical rainfall and cloudburst data for Himachal Pradesh
        </p>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div className="card-title">Data Source Notice</div>
        </div>
        <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.7 }}>
          Historical analytics use the <strong>Himachal Pradesh Rainfall Dataset</strong> from data.gov.in.
          The CSV dataset (<code>himachal_rainfall_clean.csv</code>) contains district-level annual rainfall records.
        </p>
        <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a
            href="https://data.gov.in"
            target="_blank"
            rel="noreferrer"
            className="btn-ghost"
            style={{ textDecoration: 'none', fontSize: 13 }}
          >
            🏛 data.gov.in ↗
          </a>
          <a
            href="https://mausam.imd.gov.in"
            target="_blank"
            rel="noreferrer"
            className="btn-ghost"
            style={{ textDecoration: 'none', fontSize: 13 }}
          >
            🌦 IMD ↗
          </a>
        </div>
      </div>

      {/* Placeholder for charts — coming in next iteration */}
      <div className="grid-2">
        {['Annual Rainfall Trend', 'District Risk Heatmap', 'Cloudburst Events by Month', 'IMD Warning History'].map(title => (
          <div key={title} className="card">
            <div className="card-header">
              <div className="card-title">{title}</div>
            </div>
            <div style={{
              height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text3)', fontSize: 13, flexDirection: 'column', gap: 8,
              border: '1px dashed var(--glass-border)', borderRadius: 'var(--radius-sm)',
            }}>
              <span style={{ fontSize: 24 }}>📊</span>
              <span>Chart integration — coming soon</span>
              <span style={{ fontSize: 11 }}>Will use Chart.js with IMD + data.gov.in data</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
