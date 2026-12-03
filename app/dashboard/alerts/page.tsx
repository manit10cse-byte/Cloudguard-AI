
'use client'

import { useCallback, useEffect, useState } from 'react'

interface Alert {
  id: string
  title: string
  alert_type: string
  location: string | null
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME'
  risk_score: number | null
  description: string | null
  source: string
  is_resolved: boolean
  saved_at: string
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{
    msg: string
    type: 'success' | 'error'
  } | null>(null)

  const showToast = useCallback(
    (msg: string, type: 'success' | 'error' = 'success') => {
      setToast({ msg, type })
      setTimeout(() => setToast(null), 3000)
    },
    []
  )

  // Fetch alerts when the user clicks Refresh
  const fetchAlerts = useCallback(async () => {
    setLoading(true)

    try {
      const res = await fetch('/api/alerts')

      if (!res.ok) {
        throw new Error('Failed to fetch alerts')
      }

      const result = await res.json()
      setAlerts(result.alerts ?? [])
    } catch (error) {
      console.error('Error fetching alerts:', error)
      showToast('Failed to load alerts', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  // Fetch alerts when the page initially loads
  useEffect(() => {
    let cancelled = false

    async function loadInitialAlerts() {
      try {
        const res = await fetch('/api/alerts')

        if (!res.ok) {
          throw new Error('Failed to fetch alerts')
        }

        const result = await res.json()

        if (!cancelled) {
          setAlerts(result.alerts ?? [])
        }
      } catch (error) {
        console.error('Error fetching alerts:', error)

        if (!cancelled) {
          showToast('Failed to load alerts', 'error')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadInitialAlerts()

    return () => {
      cancelled = true
    }
  }, [showToast])

  // Delete a saved alert
  async function deleteAlert(id: string) {
    try {
      const res = await fetch(
        `/api/alerts?id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      )

      if (res.ok) {
        setAlerts(prev => prev.filter(alert => alert.id !== id))
        showToast('Alert deleted')
      } else {
        showToast('Failed to delete', 'error')
      }
    } catch (error) {
      console.error('Error deleting alert:', error)
      showToast('Failed to delete', 'error')
    }
  }

  const sourceLabel: Record<string, string> = {
    OFFICIAL: '🟢 Official',
    AI_ESTIMATE: '🟣 AI Estimate',
    DEMO: '🟡 Demo',
  }

  return (
    <div className="tab-content active">
      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.msg}
        </div>
      )}

      {/* Page Header */}
      <div
        className="page-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}
      >
        <div>
          <h2 className="page-title">
            📌 Saved Disaster Alerts
          </h2>

          <p className="page-subtitle">
            Your saved alerts and reports from the AI risk assessment system
          </p>
        </div>

        <button
          className="btn-primary"
          onClick={fetchAlerts}
          disabled={loading}
        >
          ↺ Refresh
        </button>
      </div>

      {/* Filter row */}
      {!loading && alerts.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 20,
            flexWrap: 'wrap',
          }}
        >
          {(['ALL', 'EXTREME', 'HIGH', 'MODERATE', 'LOW'] as const).map(level => (
            <span
              key={level}
              className={`risk-chip ${
                level === 'ALL' ? '' : `badge-${level}`
              }`}
              style={{
                cursor: 'pointer',
                borderColor: 'var(--glass-border)',
                color: level === 'ALL' ? 'var(--text2)' : undefined,
              }}
            >
              {level}
            </span>
          ))}
        </div>
      )}

      {/* Alerts Grid */}
      {loading ? (
        <div className="alerts-grid">
          {[1, 2, 3, 4].map(i => (
            <div
              key={i}
              className="skeleton"
              style={{
                height: 180,
                borderRadius: 'var(--radius)',
              }}
            />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>

          <h3>No saved alerts yet</h3>

          <p>
            Save alerts from the Dashboard when AI risk levels are HIGH or EXTREME.
          </p>

          <a
            href="/dashboard"
            className="btn-primary"
            style={{
              display: 'inline-flex',
              marginTop: 16,
              textDecoration: 'none',
            }}
          >
            ← Go to Dashboard
          </a>
        </div>
      ) : (
        <div className="alerts-grid">
          {alerts.map(alert => (
            <div
              key={alert.id}
              id={`alert-${alert.id}`}
              className={`alert-card ${alert.severity} ${
                alert.is_resolved ? 'resolved' : ''
              }`}
              style={{
                opacity: alert.is_resolved ? 0.6 : 1,
              }}
            >
              <div className="alert-card-header">
                <div className="alert-card-title">
                  {alert.title}
                </div>

                <span
                  className={`alert-severity-badge badge-${alert.severity}`}
                >
                  {alert.severity}
                </span>
              </div>

              {alert.description && (
                <p
                  style={{
                    fontSize: 13,
                    color: 'var(--text2)',
                    lineHeight: 1.5,
                    marginTop: 4,
                  }}
                >
                  {alert.description}
                </p>
              )}

              <div className="alert-card-meta">
                {alert.location && (
                  <span>📍 {alert.location}</span>
                )}

                {alert.risk_score !== null && (
                  <span>⚡ Score: {alert.risk_score}/100</span>
                )}

                <span>
                  {sourceLabel[alert.source] ?? alert.source}
                </span>

                <span>
                  🕐 {new Date(alert.saved_at).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>

                {alert.is_resolved && (
                  <span style={{ color: 'var(--success)' }}>
                    ✔ Resolved
                  </span>
                )}
              </div>

              <div className="alert-card-actions">
                <button
                  className="delete-btn"
                  onClick={() => deleteAlert(alert.id)}
                  id={`delete-alert-${alert.id}`}
                >
                  🗑 Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
