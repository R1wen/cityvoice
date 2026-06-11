import { Suspense } from 'react'
import Navbar from '@/components/Navbar'
import SignalementForm from './SignalementForm'

export default function SignalementPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-16 px-4">
        <Suspense fallback={
          <div className="max-w-xl mx-auto flex items-center justify-center h-64">
            <span className="text-sm text-zinc-500">Chargement...</span>
          </div>
        }>
          <SignalementForm />
        </Suspense>
      </main>
    </>
  )
}
