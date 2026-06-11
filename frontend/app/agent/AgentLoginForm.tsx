'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, ChevronDown, Loader2 } from 'lucide-react'
import { loginAgent } from '@/lib/api'

const TEST_ACCOUNTS = [
  { email: 'k.mensah@mairie-lome.tg', password: 'test', arrondissement: 1, nom: 'Koami Mensah' },
  { email: 'a.tete@mairie-lome.tg', password: 'test', arrondissement: 2, nom: 'Akosua Tété' },
  { email: 'y.atikpo@mairie-lome.tg', password: 'test', arrondissement: 3, nom: 'Yao Atikpo' },
  { email: 'a.dossou@mairie-lome.tg', password: 'test', arrondissement: 4, nom: 'Afi Dossou' },
  { email: 'k.koudjo@mairie-lome.tg', password: 'test', arrondissement: 5, nom: 'Kwame Koudjo' },
]

export default function AgentLoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showTestAccounts, setShowTestAccounts] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await loginAgent(email, password)
      localStorage.setItem('cv-agent-token', result.access_token)
      localStorage.setItem('cv-agent-info', JSON.stringify(result.agent))
      router.push('/agent/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion échouée')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-sm flex flex-col gap-8">
      {/* Logo */}
      <div className="flex items-center gap-2">
        <MapPin size={16} className="text-zinc-400" />
        <span className="font-medium tracking-tight">
          <span className="text-white">City</span>
          <span className="text-zinc-400">Voice</span>
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-light text-white">Espace Agent Municipal</h1>
        <p className="text-sm text-zinc-400">Accédez à votre tableau de bord</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-zinc-500 uppercase tracking-widest">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="agent@mairie-lome.tg"
            required
            className="w-full px-4 py-3 rounded-lg border border-zinc-800 bg-surface text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-zinc-500 uppercase tracking-widest">Mot de passe</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            className="w-full px-4 py-3 rounded-lg border border-zinc-800 bg-surface text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        </div>

        {error && (
          <p className="text-sm text-red-400 px-4 py-3 rounded-lg bg-red-950/50 border border-red-900">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-100 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 size={15} className="animate-spin" />}
          {loading ? 'Connexion...' : 'Connexion'}
        </button>
      </form>

      {/* Test accounts */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowTestAccounts((p) => !p)}
          className="flex items-center gap-2 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
        >
          <ChevronDown
            size={12}
            className={`transition-transform duration-150 ${showTestAccounts ? 'rotate-180' : ''}`}
          />
          Comptes de test
        </button>

        {showTestAccounts && (
          <div className="flex flex-col gap-1 p-3 rounded-lg bg-surface-2 border border-zinc-800">
            {TEST_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email)
                  setPassword(acc.password)
                }}
                className="flex items-center justify-between text-xs text-zinc-400 hover:text-zinc-200 py-1.5 transition-colors text-left"
              >
                <span className="font-mono">{acc.email}</span>
                <span className="text-zinc-600 ml-3 flex-shrink-0">Arr. {acc.arrondissement}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
