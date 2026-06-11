'use client'

import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'

interface SignalementMapProps {
  lat: number
  lng: number
}

export default function SignalementMap({ lat, lng }: SignalementMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stateRef = useRef<{ map: any; mounted: boolean }>({ map: null, mounted: false })

  useEffect(() => {
    const st = stateRef.current
    if (st.mounted) return
    st.mounted = true

    let destroyed = false

    const initMap = async () => {
      const container = containerRef.current
      if (!container) return
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((container as any)._leaflet_id) return

      const L = (await import('leaflet')).default
      if (destroyed) return

      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const map = L.map(container, {
        center: [lat, lng],
        zoom: 16,
        zoomControl: false,
        dragging: false,
        scrollWheelZoom: false,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(map)

      L.marker([lat, lng]).addTo(map)

      st.map = map
    }

    initMap()

    return () => {
      destroyed = true
      st.mounted = false
      if (st.map) {
        st.map.remove()
        st.map = null
      }
    }
  }, [lat, lng])

  return (
    <div
      ref={containerRef}
      className="w-full h-48 rounded-lg overflow-hidden border border-zinc-800"
      style={{ minHeight: '192px' }}
    />
  )
}
