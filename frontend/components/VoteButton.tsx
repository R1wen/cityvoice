'use client'

import { useState } from 'react'
import { ThumbsUp, Loader2 } from 'lucide-react'
import { voteSignalement } from '@/lib/api'

export default function VoteButton({ ticket, initialVotes }: { ticket: string; initialVotes: number }) {
  const [votes, setVotes] = useState(initialVotes)
  const [voted, setVoted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleVote = async () => {
    if (voted || loading) return
    setLoading(true)
    setError('')
    try {
      const result = await voteSignalement(ticket)
      setVotes(result.nombre_votes)
      setVoted(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du vote')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleVote}
        disabled={voted || loading}
        className={`flex items-center gap-3 px-5 py-3 rounded-lg border text-sm transition-colors ${
          voted
            ? 'border-green-800 bg-green-950 text-green-400 cursor-default'
            : 'border-zinc-800 bg-surface text-zinc-300 hover:border-zinc-700 hover:text-white'
        } disabled:cursor-not-allowed`}
      >
        {loading ? <Loader2 size={16} className="animate-spin" /> : <ThumbsUp size={16} />}
        {voted ? 'Vote enregistré' : 'Ce problème me concerne aussi'}
        <span className="ml-auto text-xs text-zinc-500 tabular-nums">{votes}</span>
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
