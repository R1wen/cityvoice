'use client'

import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'
import type { Signalement } from '@/lib/api'

interface CarteMapProps {
  signalements: Signalement[]
  showHeatmap: boolean
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    L: any
  }
}

const URGENCE_COLOR: Record<string, string> = {
  critique: '#ef4444',
  moyen: '#f97316',
  faible: '#22c55e',
}

function buildPopupHtml(s: Signalement): string {
  const desc = s.description
    ? s.description.length > 100
      ? s.description.slice(0, 100) + '…'
      : s.description
    : ''
  const date = new Date(s.created_at).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  })
  return `
    <div style="font-family:sans-serif;min-width:200px;max-width:260px;background:#111111;padding:4px">
      <div style="font-size:11px;color:#9ca3af;margin-bottom:4px">${s.categorie} · ${date}</div>
      <p style="font-size:13px;color:#e5e7eb;margin:0 0 8px;line-height:1.4">${desc}</p>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:11px;background:#1a1a1a;color:#9ca3af;padding:2px 6px;border-radius:4px;border:1px solid #27272a">${s.statut}</span>
        <a href="/suivi/${s.numero_ticket}" style="font-size:12px;color:#ffffff;text-decoration:underline">Voir détails →</a>
      </div>
    </div>
  `
}

export default function CarteMap({ signalements, showHeatmap }: CarteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stateRef = useRef<{
    map: any
    L: any
    markersLayer: any
    heatLayer: any
    mounted: boolean
  }>({ map: null, L: null, markersLayer: null, heatLayer: null, mounted: false })

  // Keep latest signalements/showHeatmap accessible in callbacks without re-running init
  const signalementsRef = useRef(signalements)
  const showHeatmapRef = useRef(showHeatmap)

  // Init — runs once on mount, cleans up on unmount
  useEffect(() => {
    const st = stateRef.current
    // Guard against StrictMode double-invoke AND Leaflet's own internal _leaflet_id flag
    if (st.mounted) return
    st.mounted = true

    let destroyed = false

    const initMap = async () => {
      const container = containerRef.current
      if (!container) return

      // Leaflet sets _leaflet_id on the container div when a map is created.
      // If it's already set (StrictMode double-mount edge case), remove & re-add the div.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((container as any)._leaflet_id) {
        return // already initialised — skip
      }

      const L = (await import('leaflet')).default
      if (destroyed) return

      window.L = L
      st.L = L

      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const map = L.map(container, { center: [6.1375, 1.2123], zoom: 13 })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(map)

      st.map = map
      st.markersLayer = L.layerGroup().addTo(map)

      // Draw initial markers after map is ready
      updateMarkers(st, signalementsRef.current)
    }

    initMap()

    return () => {
      destroyed = true
      st.mounted = false
      if (st.map) {
        st.map.remove()
        st.map = null
        st.L = null
        st.markersLayer = null
        st.heatLayer = null
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Sync signalements → markers
  useEffect(() => {
    signalementsRef.current = signalements
    const st = stateRef.current
    if (!st.map) return
    updateMarkers(st, signalements)
  }, [signalements])

  // Sync heatmap toggle
  useEffect(() => {
    showHeatmapRef.current = showHeatmap
    const st = stateRef.current
    if (!st.map) return
    updateHeatmap(st, showHeatmap, signalementsRef.current)
  }, [showHeatmap]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ minHeight: '400px' }}
    />
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function updateMarkers(st: any, signalements: Signalement[]) {
  if (!st.map || !st.L || !st.markersLayer) return
  st.markersLayer.clearLayers()

  signalements.forEach((s) => {
    if (s.latitude == null || s.longitude == null) return
    const color = s.statut === 'resolu' ? '#6b7280' : (URGENCE_COLOR[s.urgence] ?? '#22c55e')
    const marker = st.L.circleMarker([s.latitude, s.longitude], {
      radius: 8,
      fillColor: color,
      color: '#ffffff',
      weight: 1.5,
      fillOpacity: 0.85,
    })
    marker.bindPopup(buildPopupHtml(s), { maxWidth: 280 })
    st.markersLayer.addLayer(marker)
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function updateHeatmap(st: any, show: boolean, signalements: Signalement[]) {
  if (!st.map || !st.L) return

  if (!show) {
    if (st.heatLayer) {
      st.map.removeLayer(st.heatLayer)
      st.heatLayer = null
    }
    return
  }

  const points = signalements
    .filter((s) => s.latitude != null && s.longitude != null)
    .map((s) => [s.latitude!, s.longitude!, 1.0])

  const addHeat = () => {
    if (!st.map || !st.L?.heatLayer) return
    if (st.heatLayer) st.map.removeLayer(st.heatLayer)
    st.heatLayer = st.L.heatLayer(points, { radius: 25, blur: 15, maxZoom: 17 }).addTo(st.map)
  }

  if (st.L.heatLayer) {
    addHeat()
    return
  }

  const existing = document.getElementById('leaflet-heat-script')
  if (existing) {
    existing.addEventListener('load', addHeat, { once: true })
    return
  }

  const script = document.createElement('script')
  script.id = 'leaflet-heat-script'
  script.src = 'https://unpkg.com/leaflet.heat@0.2.0/dist/leaflet-heat.js'
  script.addEventListener('load', addHeat, { once: true })
  script.addEventListener('error', () => console.warn('leaflet.heat failed to load'))
  document.head.appendChild(script)
}
