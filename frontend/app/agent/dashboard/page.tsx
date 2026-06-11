'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, MapPin } from 'lucide-react'
import type { Signalement, Agent, StatutUpdateResult } from '@/lib/api'
import { fetchAgentSignalements, updateSignalementStatut } from '@/lib/api'
import AgentSignalementCard from '@/components/AgentSignalementCard'
import StatCard from '@/components/StatCard'
import Modal from '@/components/Modal'

type TabKey = 'soumis' | 'en_cours' | 'resolu'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'soumis', label: 'À traiter' },
  { key: 'en_cours', label: 'En cours' },
  { key: 'resolu', label: 'Résolus' },
]

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-32 rounded-lg border border-zinc-800 bg-surface animate-pulse" />
      ))}
    </div>
  )
}

export default function AgentDashboard() {
  const router = useRouter()
  const [agent, setAgent] = useState<Agent | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [signalements, setSignalements] = useState<Signalement[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [activeTab, setActiveTab] = useState<TabKey>('soumis')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'resolu' | 'rejete' | null>(null)
  const [modalTargetId, setModalTargetId] = useState<string | null>(null)
  const [commentaire, setCommentaire] = useState('')

  useEffect(() => {
    const storedToken = localStorage.getItem('cv-agent-token')
    const storedAgent = localStorage.getItem('cv-agent-info')

    if (!storedToken || !storedAgent) {
      router.replace('/agent')
      return
    }

    let parsedAgent: Agent
    try {
      parsedAgent = JSON.parse(storedAgent) as Agent
    } catch {
      router.replace('/agent')
      return
    }

    setAgent(parsedAgent)
    setToken(storedToken)

    fetchAgentSignalements(storedToken)
      .then((data) => {
        setSignalements(data)
        setLoading(false)
      })
      .catch((err) => {
        if (err instanceof Error && err.message === 'UNAUTHORIZED') {
          localStorage.removeItem('cv-agent-token')
          localStorage.removeItem('cv-agent-info')
          router.replace('/agent')
        } else {
          setFetchError('Impossible de charger les signalements')
          setLoading(false)
        }
      })
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('cv-agent-token')
    localStorage.removeItem('cv-agent-info')
    router.replace('/agent')
  }

  const applyStatutUpdate = (prev: Signalement[], result: StatutUpdateResult) =>
    prev.map((s) =>
      s.id === result.id
        ? { ...s, statut: result.statut, urgence: result.urgence, updated_at: result.updated_at, resolu_at: result.resolu_at }
        : s
    )

  const handleTakeCharge = async (id: string) => {
    if (!token) return
    setActionLoading(id)
    try {
      const result = await updateSignalementStatut(id, 'en_cours', token)
      setSignalements((prev) => applyStatutUpdate(prev, result))
    } catch (err) {
      console.error('Take charge error:', err)
    } finally {
      setActionLoading(null)
    }
  }

  const handleOpenModal = (id: string, mode: 'resolu' | 'rejete') => {
    setModalTargetId(id)
    setModalMode(mode)
    setCommentaire('')
    setModalOpen(true)
  }

  const handleModalConfirm = async () => {
    if (!token || !modalTargetId || !modalMode) return
    setActionLoading(modalTargetId)
    setModalOpen(false)
    try {
      const result = await updateSignalementStatut(
        modalTargetId,
        modalMode,
        token,
        commentaire || undefined
      )
      setSignalements((prev) => applyStatutUpdate(prev, result))
    } catch (err) {
      console.error('Modal confirm error:', err)
    } finally {
      setActionLoading(null)
      setModalTargetId(null)
      setModalMode(null)
    }
  }

  const now = new Date()
  const resolusThisMonth = signalements.filter((s) => {
    if (s.statut !== 'resolu') return false
    const d = new Date(s.updated_at)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length

  const filtered = signalements.filter((s) => s.statut === activeTab)

  return (
    <div className="min-h-screen bg-base flex flex-col">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-surface px-4 h-14 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <MapPin size={16} className="text-zinc-400" />
          <span className="font-medium tracking-tight">
            <span className="text-white">City</span>
            <span className="text-zinc-400">Voice</span>
          </span>
          {agent && (
            <>
              <span className="text-zinc-700 mx-1">·</span>
              <span className="text-sm text-white">{agent.nom}</span>
              <span className="px-2 py-0.5 rounded-full text-xs bg-zinc-800 text-zinc-300 border border-zinc-700">
                Arr. {agent.arrondissement}
              </span>
            </>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <LogOut size={15} />
          Déconnexion
        </button>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 flex flex-col gap-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <StatCard label="Total assignés" value={signalements.length} />
          <StatCard label="Résolus ce mois" value={resolusThisMonth} />
          <StatCard
            label="En cours"
            value={signalements.filter((s) => s.statut === 'en_cours').length}
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-0 border-b border-zinc-800">
          {TABS.map((tab) => {
            const count = signalements.filter((s) => s.statut === tab.key).length
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-sm transition-colors border-b-2 -mb-px ${
                  activeTab === tab.key
                    ? 'border-white text-white'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {tab.label}
                <span className="ml-2 text-xs text-zinc-600">{count}</span>
              </button>
            )
          })}
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSkeleton />
        ) : fetchError ? (
          <p className="text-sm text-red-400 py-4">{fetchError}</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-zinc-500 py-12 text-center">
            Aucun signalement dans cette catégorie
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {filtered.map((s) => (
              <AgentSignalementCard
                key={s.id}
                signalement={s}
                onTakeCharge={handleTakeCharge}
                onOpenResolve={(id) => handleOpenModal(id, 'resolu')}
                onOpenReject={(id) => handleOpenModal(id, 'rejete')}
                actionLoading={actionLoading}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal résolution / rejet */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalMode === 'resolu' ? 'Marquer comme résolu' : 'Rejeter le signalement'}
        confirmLabel={modalMode === 'resolu' ? 'Marquer résolu' : 'Rejeter'}
        confirmDestructive={modalMode === 'rejete'}
        onConfirm={handleModalConfirm}
      >
        <div className="flex flex-col gap-2">
          <label className="text-sm text-zinc-400">
            Commentaire <span className="text-zinc-600">(optionnel)</span>
          </label>
          <textarea
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
            rows={3}
            placeholder={
              modalMode === 'resolu'
                ? 'Ex : Réparation effectuée par le service voirie le...'
                : 'Ex : Hors périmètre, transmis à...'
            }
            className="w-full px-4 py-3 rounded-lg border border-zinc-800 bg-surface-2 text-white text-sm placeholder:text-zinc-600 resize-none focus:outline-none focus:border-zinc-600 transition-colors"
          />
        </div>
      </Modal>
    </div>
  )
}
