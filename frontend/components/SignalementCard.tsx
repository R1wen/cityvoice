import { Construction, Droplets, Zap, Trash2, Shield, MoreHorizontal } from 'lucide-react'
import UrgenceBadge from './UrgenceBadge'
import type { Signalement } from '@/lib/api'

const CATEGORIE_ICONS: Record<string, React.ReactNode> = {
  route: <Construction size={16} className="text-zinc-400" />,
  eau: <Droplets size={16} className="text-zinc-400" />,
  electricite: <Zap size={16} className="text-zinc-400" />,
  dechets: <Trash2 size={16} className="text-zinc-400" />,
  securite: <Shield size={16} className="text-zinc-400" />,
  autre: <MoreHorizontal size={16} className="text-zinc-400" />,
}

const STATUT_LABELS: Record<string, string> = {
  soumis: 'Soumis',
  en_cours: 'En cours',
  resolu: 'Résolu',
  rejete: 'Rejeté',
}

export default function SignalementCard({ signalement }: { signalement: Signalement }) {
  const icon = CATEGORIE_ICONS[signalement.categorie] ?? CATEGORIE_ICONS.autre
  const date = new Date(signalement.created_at).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div className="flex flex-col gap-3 p-5 rounded-lg border border-zinc-800 bg-surface hover:border-zinc-700 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-xs font-mono text-zinc-500">{signalement.numero_ticket}</span>
        </div>
        <UrgenceBadge urgence={signalement.urgence} />
      </div>
      <p className="text-sm text-zinc-300 line-clamp-2">{signalement.description}</p>
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500">{signalement.adresse_approximative ?? `Arrondissement ${signalement.arrondissement}`}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500">{date}</span>
          <span className="text-xs text-zinc-600">·</span>
          <span className="text-xs text-zinc-400">{STATUT_LABELS[signalement.statut] ?? signalement.statut}</span>
        </div>
      </div>
    </div>
  )
}
