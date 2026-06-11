const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

// Stats — champs alignés avec GET /api/stats/publiques
export interface Stats {
  total_signalements: number
  total_resolus: number
  taux_resolution: number
  temps_moyen_resolution_heures: number | null
  distribution_categorie: Record<string, number>
  distribution_arrondissement: Record<string, number>
  par_statut: Record<string, number>
}

// Entrée historique — alignée avec backend: {ancien_statut, nouveau_statut, commentaire, created_at}
export interface HistoriqueEntry {
  ancien_statut: string
  nouveau_statut: string
  commentaire: string | null
  created_at: string
}

export interface Signalement {
  id: string
  numero_ticket: string
  title?: string
  categorie: string
  categorie_ia: string | null
  sous_categorie?: string | null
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
  resolu_at?: string | null
  latitude?: number
  longitude?: number
  // backend retourne "historique" dans GET /api/signalements/{ticket}
  historique?: HistoriqueEntry[]
}

// Réponse partielle du PATCH statut (pas un Signalement complet)
export interface StatutUpdateResult {
  id: string
  numero_ticket: string
  statut: string
  urgence: string
  updated_at: string
  resolu_at: string | null
  message: string
}

export interface SignalementsFilters {
  categorie?: string
  statut?: string
  urgence?: string
  arrondissement?: number
}

export interface Agent {
  id: string
  nom: string
  email: string
  arrondissement: number
  service: string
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

export async function fetchSignalements(filters?: SignalementsFilters): Promise<Signalement[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.categorie) params.set('categorie', filters.categorie)
    if (filters?.statut) params.set('statut', filters.statut)
    if (filters?.urgence) params.set('urgence', filters.urgence)
    if (filters?.arrondissement) params.set('arrondissement', String(filters.arrondissement))
    const query = params.toString() ? `?${params.toString()}` : ''
    const res = await fetch(`${BASE}/api/signalements${query}`, { cache: 'no-store' })
    if (!res.ok) return []
    return res.json()
  } catch {
    return []
  }
}

export async function loginAgent(
  email: string,
  password: string
): Promise<{ access_token: string; agent: Agent }> {
  const res = await fetch(`${BASE}/api/agents/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Identifiants incorrects' }))
    throw new Error(err.detail ?? 'Connexion échouée')
  }
  return res.json()
}

export async function fetchAgentSignalements(token: string): Promise<Signalement[]> {
  const res = await fetch(`${BASE}/api/agents/signalements`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) {
    if (res.status === 401) throw new Error('UNAUTHORIZED')
    return []
  }
  return res.json()
}

export async function updateSignalementStatut(
  id: string,
  statut: 'en_cours' | 'resolu' | 'rejete',
  token: string,
  commentaire?: string
): Promise<StatutUpdateResult> {
  const body: Record<string, string> = { statut }
  if (commentaire) body.commentaire = commentaire
  const res = await fetch(`${BASE}/api/agents/signalements/${id}/statut`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Erreur serveur' }))
    throw new Error(err.detail ?? 'Mise à jour échouée')
  }
  return res.json()
}
