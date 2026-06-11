import type { Metadata } from 'next'
import Navbar from '@/components/Navbar'
import { fetchSignalements } from '@/lib/api'
import CarteClient from './CarteClient'

export const metadata: Metadata = {
  title: 'Carte des signalements — CityVoice',
}

export default async function CartePage() {
  const initialSignalements = await fetchSignalements()

  return (
    <>
      <Navbar />
      <CarteClient initialSignalements={initialSignalements} />
    </>
  )
}
