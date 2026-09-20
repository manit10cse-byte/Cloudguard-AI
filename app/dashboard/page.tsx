'use client'

import { useEffect, useState } from 'react'

interface WeatherData {
  temperature: number
  humidity: number
  windSpeed: number
  pressure: number
  precipitation: number
  precipProbability: number
  description: string
  city: string
}

interface RiskResult {
  score: number
  level: 'LOW' | 'MODERATE' | 'HIGH' | 'EXTREME'
  color: string
  factors: { name: string; value: string; weight: number }[]
}

const RISK_LEVELS = {
  LOW:      { min: 0,  max: 24,  color: '#22c55e' },
  MODERATE: { min: 25, max: 49,  color: '#f59e0b' },
  HIGH:     { min: 50, max: 74,  color: '#f97316' },
  EXTREME:  { min: 75, max: 100, color: '#ef4444' },
}

function calcRisk(w: WeatherData): RiskResult {
  const rainScore   = Math.min(w.precipitation / 100, 1) * 0.25
  const humidScore  = Math.max(0, (w.humidity - 40) / 60) * 0.07
  const windScore   = Math.min(w.windSpeed / 80, 1) * 0.05
  const pressScore  = Math.max(0, (1013 - w.pressure) / 40) * 0.04
  const probScore   = (w.precipProbability / 100) * 0.12

  const raw   = (rainScore + humidScore + windScore + pressScore + probScore) / 0.53
  const score = Math.round(Math.min(raw * 100, 100))

  const level = score >= 75 ? 'EXTREME'
    : score >= 50 ? 'HIGH'
    : score >= 25 ? 'MODERATE'
    : 'LOW'

  return {
    score,
    level,
    color: RISK_LEVELS[level].color,
    factors: [
      { name: 'Rainfall Intensity', value: `${w.precipitation} mm/hr`, weight: 25 },
      { name: 'Precip Probability', value: `${w.precipProbability}%`,   weight: 12 },
      { name: 'Humidity',           value: `${w.humidity}%`,            weight: 7  },
      { name: 'Wind Speed',         value: `${w.windSpeed} km/h`,       weight: 5  },
      { name: 'Pressure',           value: `${w.pressure} hPa`,         weight: 4  },
    ],
  }
}

export default function DashboardPage() {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [risk, setRisk] = useState<RiskResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [city, setCity] = useState('Shimla, Himachal Pradesh')

  useEffect(() => {
    fetchWeather(31.1048, 77.1734, 'Shimla, Himachal Pradesh')

    // Try to get user location
    navigator.geolocation?.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lon } = pos.coords
        // Reverse geocode
        try {
          const r = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
            { headers: { 'Accept-Language': 'en' } }
          )
          const d = await r.json()
          const name = d.address?.city || d.address?.town || d.address?.county || 'Your Location'
          const state = d.address?.state || ''
          await fetchWeather(lat, lon, `${name}${state ? ', ' + state : ''}`)
        } catch {
          await fetchWeather(lat, lon, 'Your Location')
        }
      },
      () => {} // silently fall back to default
    )
  }, [])

  async function fetchWeather(lat: number, lon: number, cityName: string) {
    setLoading(true)
    setCity(cityName)
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,surface_pressure,` +
        `precipitation,precipitation_probability,weather_code` +
        `&hourly=precipitation_probability&timezone=auto&forecast_days=1`

      const res  = await fetch(url)
      const data = await res.json()
      const c    = data.current

      const WMO: Record<number, string> = {
        0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',
        45:'Fog',48:'Depositing fog',51:'Light drizzle',53:'Moderate drizzle',55:'Dense drizzle',
        61:'Slight rain',63:'Moderate rain',65:'Heavy rain',
        71:'Slight snow',73:'Moderate snow',75:'Heavy snow',
        80:'Slight rain showers',81:'Moderate rain showers',82:'Violent rain showers',
        95:'Thunderstorm',96:'Thunderstorm + hail',99:'Thunderstorm + heavy hail',
      }

      const wd: WeatherData = {
        temperature:       Math.round(c.temperature_2m),
        humidity:          c.relative_humidity_2m,
        windSpeed:         Math.round(c.wind_speed_10m),
        pressure:          Math.round(c.surface_pressure),
        precipitation:     c.precipitation,
        precipProbability: c.precipitation_probability ?? 0,
        description:       WMO[c.weather_code] ?? 'Unknown',
        city:              cityName,
      }

      setWeather(wd)
      setRisk(calcRisk(wd))
    } catch (err) {
      console.error('Weather fetch failed:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="tab-content active">
      {/* ── RISK BANNER ── */}
      {risk && (risk.level === 'HIGH' || risk.level === 'EXTREME') && (
        <div style={{
          background: `rgba(239,68,68,0.1)`, border: `1px solid rgba(239,68,68,0.3)`,
          borderRadius: 'var(--radius-sm)', padding: '10px 16px', marginBottom: 20,
          fontSize: 13, color: '#ef4444', display: 'flex', alignItems: 'center', gap: 8,
        }}>
          ⚡ <strong>AI RISK ESTIMATE ({risk.level}):</strong> Experimental estimate — not an official warning. Verify with IMD.
        </div>
      )}

      {/* ── WEATHER HERO ── */}
      <div className="wx-hero-row">
        {/* Live Weather Card */}
        <div className="weather-main-card">
          <div className="wx-live-tag">
            <span className="wx-live-dot" />
            <span>LIVE — Open-Meteo API</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: 20 }}>📍</span>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>
                {loading ? 'Loading...' : city}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                {new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long' })}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="skeleton" style={{ height: 80, marginBottom: 16 }} />
          ) : (
            <>
              <div className="weather-temp">
                {weather?.temperature}<span className="deg">°C</span>
              </div>
              <div className="weather-desc" style={{ marginTop: 8 }}>
                {weather?.description}
              </div>
            </>
          )}

          <div className="weather-stats">
            {[
              { icon: '💧', val: loading ? '--' : `${weather?.humidity}%`,       lbl: 'Humidity' },
              { icon: '💨', val: loading ? '--' : `${weather?.windSpeed} km/h`,   lbl: 'Wind Speed' },
              { icon: '🌡', val: loading ? '--' : `${weather?.pressure} hPa`,     lbl: 'Pressure' },
              { icon: '🌧', val: loading ? '--' : `${weather?.precipitation} mm`,  lbl: 'Precip.' },
            ].map(s => (
              <div key={s.lbl} className="stat-item">
                <span className="stat-icon">{s.icon}</span>
                <span className="stat-val">{s.val}</span>
                <span className="stat-lbl">{s.lbl}</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI Risk Gauge */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <div className="card-title">AI Risk Score</div>
          {loading ? (
            <div className="skeleton" style={{ width: 120, height: 120, borderRadius: '50%' }} />
          ) : (
            <>
              <div style={{
                width: 120, height: 120, borderRadius: '50%',
                border: `6px solid ${risk?.color ?? 'var(--text3)'}`,
                boxShadow: `0 0 30px ${risk?.color}40`,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
              }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: risk?.color }}>{risk?.score}</div>
                <div style={{ fontSize: 10, color: 'var(--text3)', letterSpacing: 1 }}>/ 100</div>
              </div>
              <div className="risk-chip" style={{ borderColor: `${risk?.color}40`, color: risk?.color }}>
                <span className="risk-dot" style={{ background: risk?.color }} />
                {risk?.level} RISK
              </div>
            </>
          )}
          <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'center' }}>
            AI ESTIMATE · NOT AN OFFICIAL FORECAST
          </div>
        </div>

        {/* Risk Factors */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Risk Factors</div>
          </div>
          {loading ? (
            [1,2,3,4,5].map(i => (
              <div key={i} className="skeleton" style={{ height: 20, marginBottom: 10 }} />
            ))
          ) : (
            risk?.factors.map(f => (
              <div key={f.name} style={{ marginBottom: 12 }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:4, color:'var(--text2)' }}>
                  <span>{f.name}</span>
                  <span style={{ color:'var(--text)' }}>{f.value}</span>
                </div>
                <div style={{ height: 4, background: 'var(--bg3)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', width: `${f.weight * 4}%`,
                    background: `linear-gradient(90deg, var(--primary), var(--accent))`,
                    borderRadius: 99,
                  }} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── QUICK LINKS ── */}
      <div className="grid-3" style={{ marginTop: 24 }}>
        {[
          { icon: '🤖', title: 'AI Advisor Chat',  desc: 'Ask the AI about disaster risk, preparedness, or current conditions.', href: '/dashboard/chat',    color: 'var(--accent)' },
          { icon: '📌', title: 'Saved Alerts',     desc: 'View and manage your saved disaster alert reports.', href: '/dashboard/alerts',  color: 'var(--warning)' },
          { icon: '🗺',  title: 'Risk Map',         desc: 'Interactive map with risk zones and historical cloudburst hotspots.', href: '/dashboard/map',     color: 'var(--primary)' },
        ].map(card => (
          <a key={card.title} href={card.href} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 30px rgba(0,0,0,0.3)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLDivElement).style.transform = ''
                ;(e.currentTarget as HTMLDivElement).style.boxShadow = ''
              }}
            >
              <div style={{ fontSize: 32, marginBottom: 12 }}>{card.icon}</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', marginBottom: 8 }}>{card.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text3)', lineHeight: 1.5 }}>{card.desc}</div>
              <div style={{ marginTop: 16, color: card.color, fontSize: 13, fontWeight: 600 }}>Open →</div>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
}
