'use client'

import dynamic from 'next/dynamic'

const SignalementMapWrapper = dynamic(() => import('./SignalementMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-48 rounded-lg border border-zinc-800 bg-surface flex items-center justify-center">
      <span className="text-sm text-zinc-500">Chargement de la carte...</span>
    </div>
  ),
})

export default SignalementMapWrapper
