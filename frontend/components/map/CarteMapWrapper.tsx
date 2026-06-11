'use client'

import dynamic from 'next/dynamic'
import type { Signalement } from '@/lib/api'

const CarteMap = dynamic(() => import('./CarteMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-surface flex items-center justify-center" style={{ minHeight: '400px' }}>
      <span className="text-sm text-zinc-500">Chargement de la carte...</span>
    </div>
  ),
})

interface CarteMapWrapperProps {
  signalements: Signalement[]
  showHeatmap: boolean
}

export default function CarteMapWrapper({ signalements, showHeatmap }: CarteMapWrapperProps) {
  return <CarteMap signalements={signalements} showHeatmap={showHeatmap} />
}
