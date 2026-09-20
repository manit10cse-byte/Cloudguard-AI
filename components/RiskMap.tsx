'use client'

import { useEffect } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Historical cloudburst hotspots in Himachal Pradesh
const HOTSPOTS = [
  { lat: 31.58, lon: 77.11, name: 'Kinnaur', severity: 'EXTREME', events: 12 },
  { lat: 31.35, lon: 77.20, name: 'Rampur Bushahar', severity: 'HIGH', events: 8 },
  { lat: 32.10, lon: 77.65, name: 'Kullu Valley', severity: 'HIGH', events: 15 },
  { lat: 31.83, lon: 77.19, name: 'Shimla Hills', severity: 'MODERATE', events: 6 },
  { lat: 32.76, lon: 76.77, name: 'Mandi District', severity: 'HIGH', events: 11 },
  { lat: 32.22, lon: 76.32, name: 'Kangra Valley', severity: 'MODERATE', events: 9 },
  { lat: 31.10, lon: 77.17, name: 'Shimla City', severity: 'MODERATE', events: 5 },
  { lat: 30.89, lon: 77.56, name: 'Chail', severity: 'LOW', events: 3 },
  { lat: 32.56, lon: 76.00, name: 'Dharamshala', severity: 'MODERATE', events: 7 },
  { lat: 31.18, lon: 77.83, name: 'Sarahan', severity: 'EXTREME', events: 14 },
]

const SEVERITY_COLORS: Record<string, string> = {
  LOW:      '#22c55e',
  MODERATE: '#f59e0b',
  HIGH:     '#f97316',
  EXTREME:  '#ef4444',
}

export default function RiskMap() {
  useEffect(() => {
    // Fix for default marker icons in webpack
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (L.Icon.Default.prototype as any)._getIconUrl
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    })

    const map = L.map('leaflet-map', {
      center: [31.80, 77.30],
      zoom: 8,
    })

    // Dark tile layer from CartoDB
    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '©OpenStreetMap, ©CartoDB',
        maxZoom: 19,
      }
    ).addTo(map)

    // Add hotspot circles
    HOTSPOTS.forEach(h => {
      const color = SEVERITY_COLORS[h.severity]

      // Pulsing circle
      L.circle([h.lat, h.lon], {
        radius:      h.events * 1500,
        color,
        fillColor:   color,
        fillOpacity: 0.15,
        weight:      1,
      }).addTo(map).bindPopup(`
        <div style="font-family:Inter,sans-serif;min-width:180px">
          <div style="font-weight:700;font-size:14px;margin-bottom:6px">${h.name}</div>
          <div style="font-size:12px;color:#94a3b8">Severity: <strong style="color:${color}">${h.severity}</strong></div>
          <div style="font-size:12px;color:#94a3b8">Historical events: ${h.events}</div>
          <div style="font-size:10px;color:#64748b;margin-top:6px">Source: DEMO data only</div>
        </div>
      `)

      // Marker dot
      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:12px;height:12px;border-radius:50%;
          background:${color};border:2px solid white;
          box-shadow:0 0 12px ${color};
        "></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      })

      L.marker([h.lat, h.lon], { icon })
        .addTo(map)
        .bindTooltip(h.name, { permanent: false, direction: 'top' })
    })

    // Legend
    const legend = new L.Control({ position: 'bottomright' })
    legend.onAdd = () => {
      const div = L.DomUtil.create('div')
      div.innerHTML = `
        <div style="background:rgba(6,13,26,0.9);border:1px solid rgba(255,255,255,0.08);
          border-radius:10px;padding:12px;font-family:Inter,sans-serif;font-size:12px;color:#e2e8f0">
          <div style="font-weight:700;margin-bottom:8px;letter-spacing:1px">RISK LEVELS</div>
          ${Object.entries(SEVERITY_COLORS).map(([level, color]) => `
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px">
              <div style="width:10px;height:10px;border-radius:50%;background:${color}"></div>
              <span>${level}</span>
            </div>
          `).join('')}
          <div style="font-size:10px;color:#64748b;margin-top:8px">⚠ DEMO data only</div>
        </div>
      `
      return div
    }
    legend.addTo(map)

    return () => { map.remove() }
  }, [])

  return <div id="leaflet-map" style={{ width: '100%', height: '100%' }} />
}
