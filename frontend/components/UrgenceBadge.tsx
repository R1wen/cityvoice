type Urgence = 'faible' | 'moyen' | 'critique'

const URGENCE_CONFIG: Record<Urgence, { label: string; className: string }> = {
  faible: { label: 'Faible', className: 'bg-zinc-800 text-zinc-300' },
  moyen: { label: 'Moyen', className: 'bg-orange-950 text-orange-400 border border-orange-900' },
  critique: { label: 'Critique', className: 'bg-red-950 text-red-400 border border-red-900' },
}

export default function UrgenceBadge({ urgence }: { urgence: string }) {
  const config = URGENCE_CONFIG[urgence as Urgence] ?? URGENCE_CONFIG.faible
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  )
}
