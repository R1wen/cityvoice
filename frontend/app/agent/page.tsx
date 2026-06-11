import type { Metadata } from 'next'
import AgentLoginForm from './AgentLoginForm'

export const metadata: Metadata = {
  title: 'Espace Agent — CityVoice',
}

export default function AgentLoginPage() {
  return (
    <main className="min-h-screen bg-base flex items-center justify-center px-4">
      <AgentLoginForm />
    </main>
  )
}
