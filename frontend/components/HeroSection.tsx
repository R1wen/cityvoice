'use client'

import { useState } from 'react'
import Link from 'next/link'
import Navbar from './Navbar'

const CONTENT = {
  fr: {
    title: 'La voix des citoyens de Lomé',
    subtitle: 'Signalez un problème urbain en moins de 60 secondes',
  },
  ewe: {
    title: 'Ŋutifafa ƒe gbɔgbɔe',
    subtitle: 'Ɖo nkeke 60 me wɔe',
  },
}

export default function HeroSection() {
  const [lang, setLang] = useState<'fr' | 'ewe'>('fr')
  const content = CONTENT[lang]

  return (
    <>
      <Navbar lang={lang} onLangChange={setLang} showLangToggle />

      <section className="relative min-h-[92vh] flex flex-col items-center justify-center px-4 bg-linear-to-b from-zinc-950 to-black">
        <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg font-medium tracking-tight">
              <span className="text-white">City</span>
              <span className="text-zinc-400">Voice</span>
            </span>
          </div>

          <h1 className="text-5xl sm:text-6xl font-light text-white leading-tight tracking-tight">
            {content.title}
          </h1>

          <p className="text-lg text-zinc-400 max-w-xl">
            {content.subtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <Link
              href="/signalement"
              className="px-6 py-2.5 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-100 transition-colors"
            >
              Faire un signalement
            </Link>
            <Link
              href="#carte"
              className="px-6 py-2.5 rounded-lg border border-zinc-700 text-white text-sm font-medium hover:border-zinc-500 transition-colors"
            >
              Voir la carte
            </Link>
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
          <div className="w-px h-10 bg-linear-to-b from-zinc-600 to-transparent" />
        </div>
      </section>
    </>
  )
}
