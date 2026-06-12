import Link from 'next/link'
import { Construction, Droplets, Zap, Trash2, Shield, MoreHorizontal } from 'lucide-react'
import HeroSection from '@/components/HeroSection'
import StatCard from '@/components/StatCard'
import { fetchStats } from '@/lib/api'

const CATEGORIES = [
  { key: 'route', label: 'Voirie & Routes', icon: <Construction size={22} className="text-zinc-400" /> },
  { key: 'eau', label: 'Eau & Assainissement', icon: <Droplets size={22} className="text-zinc-400" /> },
  { key: 'electricite', label: 'Électricité', icon: <Zap size={22} className="text-zinc-400" /> },
  { key: 'dechets', label: 'Déchets', icon: <Trash2 size={22} className="text-zinc-400" /> },
  { key: 'securite', label: 'Sécurité', icon: <Shield size={22} className="text-zinc-400" /> },
  { key: 'autre', label: 'Autre', icon: <MoreHorizontal size={22} className="text-zinc-400" /> },
]

export default async function Home() {
  const stats = await fetchStats()

  const totalTraites = stats ? (stats.total_resolus ?? 0) : '—'
  const tauxResolution = stats ? `${Math.round(stats.taux_resolution ?? 0)}%` : '—'
  const delaiMoyen = stats?.temps_moyen_resolution_heures
    ? `${Math.round(stats.temps_moyen_resolution_heures)}h`
    : '—'

  return (
    <>
      <main className="flex flex-col">
        {/* Hero */}
        <HeroSection />

        {/* Stats */}
        <section className="px-4 py-16 border-t border-zinc-900">
          <div className="max-w-5xl mx-auto">
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-6">En chiffres</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard label="Signalements traités" value={totalTraites} />
              <StatCard label="Taux de résolution" value={tauxResolution} />
              <StatCard label="Délai moyen de résolution" value={delaiMoyen} />
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="px-4 py-16 border-t border-zinc-900">
          <div className="max-w-5xl mx-auto">
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-2">Catégories</p>
            <h2 className="text-2xl font-light text-white mb-8">Que souhaitez-vous signaler ?</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {CATEGORIES.map((cat) => (
                <Link
                  key={cat.key}
                  href={`/signalement?categorie=${cat.key}`}
                  className="flex items-center gap-3 p-4 rounded-lg border border-zinc-800 bg-surface hover:border-zinc-700 hover:bg-surface-2 transition-colors"
                >
                  {cat.icon}
                  <span className="text-sm text-zinc-300">{cat.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="px-4 py-20 border-t border-zinc-900 bg-surface">
          <div className="max-w-5xl mx-auto text-center flex flex-col items-center gap-6">
            <h2 className="text-3xl sm:text-4xl font-light text-white">
              Votre ville vous appartient
            </h2>
            <p className="text-zinc-400 max-w-md">
              Chaque signalement compte. Ensemble, améliorons Lomé.
            </p>
            <Link
              href="/signalement"
              className="px-8 py-3 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-100 transition-colors"
            >
              Signaler maintenant
            </Link>
          </div>
        </section>

        {/* Footer minimal */}
        <footer className="px-4 py-8 border-t border-zinc-900">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <span className="text-sm">
              <span className="text-zinc-400">City</span>
              <span className="text-zinc-600">Voice</span>
              <span className="text-zinc-700"> — Lomé, Togo</span>
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/agent"
                className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
              >
                Espace agent
              </Link>
              <span className="text-xs text-zinc-700">Money Vibes Group · 2026</span>
            </div>
          </div>
        </footer>
      </main>
    </>
  )
}
