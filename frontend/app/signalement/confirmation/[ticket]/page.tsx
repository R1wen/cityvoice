import Link from 'next/link'
import { CheckCircle, ArrowRight, Plus } from 'lucide-react'
import Navbar from '@/components/Navbar'
import UrgenceBadge from '@/components/UrgenceBadge'
import { fetchSignalement } from '@/lib/api'

const CATEGORIE_LABELS: Record<string, string> = {
  route: 'Voirie & Routes',
  eau: 'Eau & Assainissement',
  electricite: 'Électricité',
  dechets: 'Déchets',
  securite: 'Sécurité',
  autre: 'Autre',
}

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ ticket: string }>
}) {
  const { ticket } = await params
  const signalement = await fetchSignalement(ticket)

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full flex flex-col items-center gap-8 text-center">
          {/* Checkmark animé */}
          <div className="flex items-center justify-center w-20 h-20 rounded-full bg-green-950 border border-green-800">
            <CheckCircle size={40} className="text-green-500 animate-[scale-in_0.4s_ease-out]" />
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm text-zinc-500 uppercase tracking-widest">Signalement enregistré</p>
            <p className="text-4xl font-mono font-light text-white tracking-wider">{ticket}</p>
          </div>

          {signalement ? (
            <div className="w-full flex flex-col gap-3 p-5 rounded-lg border border-zinc-800 bg-surface text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500">Catégorie détectée par l&apos;IA</span>
                <span className="text-sm text-zinc-200">
                  {CATEGORIE_LABELS[signalement.categorie_ia ?? signalement.categorie] ?? signalement.categorie}
                </span>
              </div>
              <div className="h-px bg-zinc-800" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-500">Niveau d&apos;urgence</span>
                <UrgenceBadge urgence={signalement.urgence} />
              </div>
              {signalement.service_assigne && (
                <>
                  <div className="h-px bg-zinc-800" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-500">Transmis à</span>
                    <span className="text-sm text-zinc-200">{signalement.service_assigne}</span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="w-full p-5 rounded-lg border border-zinc-800 bg-surface">
              <p className="text-sm text-zinc-500">Votre signalement a bien été enregistré.</p>
            </div>
          )}

          <p className="text-sm text-zinc-400 max-w-xs">
            Conservez votre numéro de ticket pour suivre l&apos;avancement de votre signalement.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <Link
              href={`/suivi/${ticket}`}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-100 transition-colors"
            >
              Suivre mon signalement <ArrowRight size={15} />
            </Link>
            <Link
              href="/signalement"
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg border border-zinc-800 text-zinc-300 text-sm hover:border-zinc-700 transition-colors"
            >
              <Plus size={15} /> Autre signalement
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}
