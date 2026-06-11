'use client'

import dynamic from 'next/dynamic'

const LeafletMapWrapper = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 rounded-lg border border-zinc-800 bg-surface flex items-center justify-center">
      <span className="text-sm text-zinc-500">Chargement de la carte...</span>
    </div>
  ),
})

export default LeafletMapWrapper
