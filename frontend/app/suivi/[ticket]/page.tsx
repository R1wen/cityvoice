import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { Construction, Droplets, Zap, Trash2, Shield, MoreHorizontal, ArrowLeft } from 'lucide-react'
import Navbar from '@/components/Navbar'
import UrgenceBadge from '@/components/UrgenceBadge'
import VoteButton from '@/components/VoteButton'
import SignalementMapWrapper from '@/components/map/SignalementMapWrapper'
import { fetchSignalement } from '@/lib/api'

const CATEGORIE_LABELS: Record<string, string> = {
  route: 'Voirie & Routes',
  eau: 'Eau & Assainissement',
  electricite: 'Électricité',
  dechets: 'Déchets',
  securite: 'Sécurité',
  autre: 'Autre',
}

const CATEGORIE_ICONS: Record<string, React.ReactNode> = {
  route: <Construction size={16} className="text-zinc-400" />,
  eau: <Droplets size={16} className="text-zinc-400" />,
  electricite: <Zap size={16} className="text-zinc-400" />,
  dechets: <Trash2 size={16} className="text-zinc-400" />,
  securite: <Shield size={16} className="text-zinc-400" />,
  autre: <MoreHorizontal size={16} className="text-zinc-400" />,
}

const STATUT_CONFIG: Record<string, { label: string; className: string }> = {
  soumis: { label: 'Soumis', className: 'bg-zinc-800 text-zinc-300' },
  en_cours: { label: 'En cours', className: 'bg-blue-950 text-blue-400 border border-blue-900' },
  resolu: { label: 'Résolu', className: 'bg-green-950 text-green-400 border border-green-900' },
  rejete: { label: 'Rejeté', className: 'bg-red-950 text-red-400 border border-red-900' },
}

export default async function SuiviPage({
  params,
}: {
  params: Promise<{ ticket: string }>
}) {
  const { ticket } = await params
  const signalement = await fetchSignalement(ticket)

  if (!signalement) notFound()

  const statut = STATUT_CONFIG[signalement.statut] ?? STATUT_CONFIG.soumis
  const icon = CATEGORIE_ICONS[signalement.categorie] ?? CATEGORIE_ICONS.autre
  const historique = signalement.historique_statuts ?? []

  const dateCreation = new Date(signalement.created_at).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-16 px-4">
        <div className="max-w-2xl mx-auto flex flex-col gap-8">

          {/* Back */}
          <Link href="/" className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300 transition-colors w-fit">
            <ArrowLeft size={15} /> Accueil
          </Link>

          {/* Header */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-2xl font-mono font-light text-white">{signalement.numero_ticket}</span>
              <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-medium ${statut.className}`}>
                {statut.label}
              </span>
              <UrgenceBadge urgence={signalement.urgence} />
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-500">
              {icon}
              <span>{CATEGORIE_LABELS[signalement.categorie] ?? signalement.categorie}</span>
              <span className="text-zinc-700">·</span>
              <span>{dateCreation}</span>
            </div>
          </div>

          {/* Description */}
          <div className="p-5 rounded-lg border border-zinc-800 bg-surface">
            <p className="text-sm text-zinc-300 leading-relaxed">{signalement.description}</p>
            {signalement.adresse_approximative && (
              <p className="mt-3 text-xs text-zinc-600">{signalement.adresse_approximative}</p>
            )}
          </div>

          {/* Photo */}
          {signalement.photo_url && (
            <div className="rounded-lg overflow-hidden border border-zinc-800">
              <Image
                src={signalement.photo_url}
                alt="Photo du signalement"
                width={672}
                height={400}
                className="w-full object-cover max-h-80"
                unoptimized
              />
            </div>
          )}

          {/* Carte */}
          {signalement.latitude && signalement.longitude && (
            <SignalementMapWrapper lat={signalement.latitude} lng={signalement.longitude} />
          )}

          {/* Timeline */}
          {historique.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-xs text-zinc-600 uppercase tracking-widest mb-4">Historique</p>
              <div className="flex flex-col gap-0">
                {historique.map((h, i) => {
                  const hStatut = STATUT_CONFIG[h.statut] ?? STATUT_CONFIG.soumis
                  const hDate = new Date(h.created_at).toLocaleDateString('fr-FR', {
                    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                  })
                  return (
                    <div key={h.id} className="flex gap-4">
                      {/* Timeline line + dot */}
                      <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-zinc-600 mt-1 shrink-0" />
                        {i < historique.length - 1 && <div className="w-px flex-1 bg-zinc-800 mt-1" />}
                      </div>
                      {/* Content */}
                      <div className="flex flex-col gap-1 pb-6">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${hStatut.className}`}>
                            {hStatut.label}
                          </span>
                          <span className="text-xs text-zinc-600">{hDate}</span>
                        </div>
                        {h.commentaire && (
                          <p className="text-sm text-zinc-400">{h.commentaire}</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Vote */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-zinc-600 uppercase tracking-widest">Soutenir ce signalement</p>
            <VoteButton ticket={signalement.numero_ticket} initialVotes={signalement.nombre_votes} />
          </div>

        </div>
      </main>
    </>
  )
}
