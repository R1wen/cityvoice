'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Menu, X, Flame, Construction, Droplets, Zap, Trash2, Shield, MoreHorizontal } from 'lucide-react'
import type { Signalement, SignalementsFilters } from '@/lib/api'
import { fetchSignalements } from '@/lib/api'
import SignalementCard from '@/components/SignalementCard'
import CarteMapWrapper from '@/components/map/CarteMapWrapper'

const CATEGORIES = [
  { key: 'route', label: 'Voirie', icon: Construction },
  { key: 'eau', label: 'Eau', icon: Droplets },
  { key: 'electricite', label: 'Électricité', icon: Zap },
  { key: 'dechets', label: 'Déchets', icon: Trash2 },
  { key: 'securite', label: 'Sécurité', icon: Shield },
  { key: 'autre', label: 'Autre', icon: MoreHorizontal },
]

const STATUTS = [
  { key: '', label: 'Tous' },
  { key: 'soumis', label: 'Soumis' },
  { key: 'en_cours', label: 'En cours' },
  { key: 'resolu', label: 'Résolu' },
  { key: 'rejete', label: 'Rejeté' },
]

const URGENCES = [
  { key: '', label: 'Toutes' },
  { key: 'critique', label: 'Critique' },
  { key: 'moyen', label: 'Moyen' },
  { key: 'faible', label: 'Faible' },
]

interface Filters {
  categories: string[]
  statut: string
  urgence: string
  arrondissement: number
}

const DEFAULT_FILTERS: Filters = {
  categories: [],
  statut: '',
  urgence: '',
  arrondissement: 0,
}

export default function CarteClient({ initialSignalements }: { initialSignalements: Signalement[] }) {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [signalements, setSignalements] = useState<Signalement[]>(initialSignalements)
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(false)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    const controller = new AbortController()
    setLoading(true)

    const params: SignalementsFilters = {}
    if (filters.categories.length === 1) params.categorie = filters.categories[0]
    if (filters.statut) params.statut = filters.statut
    if (filters.urgence) params.urgence = filters.urgence
    if (filters.arrondissement) params.arrondissement = filters.arrondissement

    fetchSignalements(params)
      .then((data) => {
        if (!controller.signal.aborted) setSignalements(data)
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [filters])

  const toggleCategory = (key: string) => {
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(key)
        ? prev.categories.filter((c) => c !== key)
        : [...prev.categories, key],
    }))
  }

  return (
    <main className="flex h-screen pt-14 overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`
          fixed md:relative z-30 top-14 h-[calc(100vh-3.5rem)]
          w-80 flex-shrink-0 flex flex-col
          bg-base border-r border-zinc-800
          transition-transform duration-200
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-900">
          <h1 className="text-sm font-medium text-white">Filtres</h1>
          <button
            className="md:hidden p-1 rounded text-zinc-500 hover:text-white transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        {/* Filters */}
        <div className="flex-shrink-0 overflow-y-auto px-4 py-4 flex flex-col gap-5 border-b border-zinc-900">
          {/* Catégorie */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-zinc-600 uppercase tracking-widest">Catégorie</p>
            <div className="flex flex-col gap-1.5">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon
                const checked = filters.categories.includes(cat.key)
                return (
                  <label key={cat.key} className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat.key)}
                      className="w-4 h-4 rounded border-zinc-700 accent-white cursor-pointer"
                    />
                    <Icon size={14} className="text-zinc-500 group-hover:text-zinc-300 transition-colors" />
                    <span className="text-sm text-zinc-400 group-hover:text-zinc-200 transition-colors">
                      {cat.label}
                    </span>
                  </label>
                )
              })}
            </div>
            {filters.categories.length > 1 && (
              <p className="text-xs text-zinc-600 italic">Sélection multiple → tous affichés</p>
            )}
          </div>

          {/* Statut */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-zinc-600 uppercase tracking-widest">Statut</p>
            <div className="flex flex-col gap-1.5">
              {STATUTS.map((s) => (
                <label key={s.key} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name="statut"
                    value={s.key}
                    checked={filters.statut === s.key}
                    onChange={() => setFilters((p) => ({ ...p, statut: s.key }))}
                    className="w-4 h-4 accent-white cursor-pointer"
                  />
                  <span className="text-sm text-zinc-400 group-hover:text-zinc-200 transition-colors">
                    {s.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Urgence */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-zinc-600 uppercase tracking-widest">Urgence</p>
            <div className="flex flex-col gap-1.5">
              {URGENCES.map((u) => (
                <label key={u.key} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="radio"
                    name="urgence"
                    value={u.key}
                    checked={filters.urgence === u.key}
                    onChange={() => setFilters((p) => ({ ...p, urgence: u.key }))}
                    className="w-4 h-4 accent-white cursor-pointer"
                  />
                  <span className="text-sm text-zinc-400 group-hover:text-zinc-200 transition-colors">
                    {u.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Arrondissement */}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-zinc-600 uppercase tracking-widest">Arrondissement</p>
            <select
              value={filters.arrondissement}
              onChange={(e) =>
                setFilters((p) => ({ ...p, arrondissement: Number(e.target.value) }))
              }
              className="w-full px-3 py-2 rounded-lg border border-zinc-800 bg-surface text-white text-sm focus:outline-none focus:border-zinc-600 cursor-pointer"
            >
              <option value={0}>Tous</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  Arrondissement {n}
                </option>
              ))}
            </select>
          </div>

          {/* Reset */}
          {(filters.categories.length > 0 || filters.statut || filters.urgence || filters.arrondissement > 0) && (
            <button
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors text-left"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>

        {/* Result count */}
        <p className="flex-shrink-0 text-xs text-zinc-500 px-4 py-3 border-b border-zinc-900">
          {loading ? 'Mise à jour...' : `${signalements.length} signalement${signalements.length !== 1 ? 's' : ''}`}
        </p>

        {/* Card list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {signalements.length === 0 && !loading ? (
            <p className="text-sm text-zinc-600 py-4 text-center">Aucun résultat</p>
          ) : (
            signalements.map((s) => (
              <Link key={s.id} href={`/suivi/${s.numero_ticket}`}>
                <SignalementCard signalement={s} />
              </Link>
            ))
          )}
        </div>
      </aside>

      {/* Map area */}
      <div className="flex-1 relative overflow-hidden">
        {/* Mobile sidebar toggle */}
        <button
          className="md:hidden absolute top-4 left-4 z-20 p-2 rounded-lg border border-zinc-700 bg-surface text-white"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu size={16} />
        </button>

        {/* Heatmap toggle */}
        <button
          onClick={() => setShowHeatmap((p) => !p)}
          className={`absolute top-4 right-4 z-20 flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
            showHeatmap
              ? 'border-orange-700 bg-orange-950/50 text-orange-400'
              : 'border-zinc-700 bg-surface text-zinc-400 hover:text-white hover:border-zinc-600'
          }`}
        >
          <Flame size={13} />
          {showHeatmap ? 'Masquer chaleur' : 'Carte de chaleur'}
        </button>

        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 z-10 bg-black/20 flex items-center justify-center pointer-events-none">
            <span className="text-sm text-zinc-300 bg-surface px-4 py-2 rounded-lg border border-zinc-800">
              Mise à jour...
            </span>
          </div>
        )}

        <CarteMapWrapper signalements={signalements} showHeatmap={showHeatmap} />
      </div>
    </main>
  )
}
