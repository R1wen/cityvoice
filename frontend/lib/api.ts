const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

export interface Stats {
  total_signalements: number
  signalements_resolus: number
  taux_resolution: number
  delai_moyen_resolution_heures: number | null
  par_categorie: Record<string, number>
  par_statut: Record<string, number>
  par_urgence: Record<string, number>
}

export interface HistoriqueStatut {
  id: string
  statut: string
  commentaire: string | null
  created_at: string
  agent_email?: string
}

export interface Signalement {
  id: string
  numero_ticket: string
  categorie: string
  categorie_ia: string | null
  description: string
  adresse_approximative: string | null
  arrondissement: number
  statut: string
  urgence: string
  score_ia: number | null
  service_assigne: string | null
  photo_url: string | null
  nombre_votes: number
  est_doublon: boolean
  ticket_parent_id: string | null
  created_at: string
  updated_at: string
  latitude?: number
  longitude?: number
  historique_statuts?: HistoriqueStatut[]
}

export async function fetchStats(): Promise<Stats | null> {
  try {
    const res = await fetch(`${BASE}/api/stats/publiques`, { next: { revalidate: 60 } })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export async function fetchSignalement(ticket: string): Promise<Signalement | null> {
  try {
    const res = await fetch(`${BASE}/api/signalements/${ticket}`, { cache: 'no-store' })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export async function createSignalement(formData: FormData): Promise<Signalement> {
  const res = await fetch(`${BASE}/api/signalements`, {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Erreur serveur' }))
    throw new Error(err.detail ?? 'Erreur lors de la création du signalement')
  }
  return res.json()
}

export async function voteSignalement(ticket: string): Promise<{ nombre_votes: number }> {
  const res = await fetch(`${BASE}/api/signalements/${ticket}/vote`, { method: 'POST' })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Erreur' }))
    throw new Error(err.detail ?? 'Erreur lors du vote')
  }
  return res.json()
}
