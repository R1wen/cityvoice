'use client'

import Image from 'next/image'
import { Construction, Droplets, Zap, Trash2, Shield, MoreHorizontal, Loader2 } from 'lucide-react'
import UrgenceBadge from './UrgenceBadge'
import type { Signalement } from '@/lib/api'

const CATEGORIE_ICONS: Record<string, React.ElementType> = {
  route: Construction,
  eau: Droplets,
  electricite: Zap,
  dechets: Trash2,
  securite: Shield,
  autre: MoreHorizontal,
}

const STATUT_CONFIG: Record<string, { label: string; className: string }> = {
  soumis: { label: 'Soumis', className: 'bg-zinc-800 text-zinc-400' },
  en_cours: { label: 'En cours', className: 'bg-blue-950 text-blue-400 border border-blue-900' },
  resolu: { label: 'Résolu', className: 'bg-green-950 text-green-400 border border-green-900' },
  rejete: { label: 'Rejeté', className: 'bg-zinc-900 text-zinc-500' },
}

interface AgentSignalementCardProps {
  signalement: Signalement
  onTakeCharge: (id: string) => void
  onOpenResolve: (id: string) => void
  onOpenReject: (id: string) => void
  actionLoading?: string | null
}

export default function AgentSignalementCard({
  signalement: s,
  onTakeCharge,
  onOpenResolve,
  onOpenReject,
  actionLoading,
}: AgentSignalementCardProps) {
  const Icon = CATEGORIE_ICONS[s.categorie] ?? MoreHorizontal
  const statut = STATUT_CONFIG[s.statut] ?? STATUT_CONFIG.soumis
  const date = new Date(s.created_at).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const isLoading = actionLoading === s.id

  return (
    <div className="flex gap-4 p-4 rounded-lg border border-zinc-800 bg-surface hover:border-zinc-700 transition-colors">
      {/* Photo ou icône */}
      <div className="flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border border-zinc-800 bg-surface-2 flex items-center justify-center">
        {s.photo_url ? (
          <Image
            src={s.photo_url}
            alt="Photo signalement"
            width={80}
            height={80}
            className="object-cover w-full h-full"
            unoptimized
          />
        ) : (
          <Icon size={24} className="text-zinc-600" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        {/* Row 1: identifiers */}
        <div className="flex flex-wrap items-center gap-2">
          <Icon size={14} className="text-zinc-500 flex-shrink-0" />
          <span className="text-xs font-mono text-zinc-500">{s.numero_ticket}</span>
          <UrgenceBadge urgence={s.urgence} />
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statut.className}`}
          >
            {statut.label}
          </span>
        </div>

        {/* Row 2: description */}
        <p className="text-sm text-zinc-300 line-clamp-2 leading-relaxed">{s.description}</p>

        {/* Row 3: meta + actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-zinc-500">{date}</span>
            {s.adresse_approximative && (
              <span className="text-xs text-zinc-600 truncate max-w-xs">{s.adresse_approximative}</span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {s.statut === 'soumis' && (
              <button
                onClick={() => onTakeCharge(s.id)}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 text-white text-xs hover:border-zinc-500 transition-colors disabled:opacity-50"
              >
                {isLoading && <Loader2 size={11} className="animate-spin" />}
                Prendre en charge
              </button>
            )}

            {s.statut === 'en_cours' && (
              <button
                onClick={() => onOpenResolve(s.id)}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black text-xs font-medium hover:bg-zinc-100 transition-colors disabled:opacity-50"
              >
                {isLoading && <Loader2 size={11} className="animate-spin" />}
                Marquer résolu
              </button>
            )}

            {(s.statut === 'soumis' || s.statut === 'en_cours') && (
              <button
                onClick={() => onOpenReject(s.id)}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-900 text-red-400 text-xs hover:border-red-700 transition-colors disabled:opacity-50"
              >
                {isLoading && <Loader2 size={11} className="animate-spin" />}
                Rejeter
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
