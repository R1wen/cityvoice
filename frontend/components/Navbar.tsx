'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MapPin, Sun, Moon } from 'lucide-react'
import { useTheme } from './ThemeProvider'

interface NavbarProps {
  lang?: 'fr' | 'ewe'
  onLangChange?: (lang: 'fr' | 'ewe') => void
  showLangToggle?: boolean
}

export default function Navbar({ lang, onLangChange, showLangToggle = false }: NavbarProps) {
  const pathname = usePathname()
  const { theme, toggle } = useTheme()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-zinc-800 bg-base/90 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <MapPin size={18} className="text-zinc-400" />
          <span className="font-medium tracking-tight">
            <span className="text-white">City</span>
            <span className="text-zinc-400">Voice</span>
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <nav className="flex items-center gap-1">
            <Link
              href="/signalement"
              className={`px-3 py-1.5 rounded text-sm transition-colors ${
                pathname.startsWith('/signalement')
                  ? 'text-white bg-zinc-800'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Signaler
            </Link>
            <Link
              href="/suivi"
              className={`px-3 py-1.5 rounded text-sm transition-colors ${
                pathname.startsWith('/suivi')
                  ? 'text-white bg-zinc-800'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Suivi
            </Link>
          </nav>

          <div className="w-px h-4 bg-zinc-800 mx-1" />

          {/* Language toggle — visible only on landing */}
          {showLangToggle && onLangChange && lang && (
            <div className="flex items-center gap-0.5 rounded-full border border-zinc-800 p-0.5">
              <button
                onClick={() => onLangChange('fr')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  lang === 'fr' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                FR
              </button>
              <button
                onClick={() => onLangChange('ewe')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  lang === 'ewe' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                EWE
              </button>
            </div>
          )}

          {/* Theme toggle */}
          <button
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
            className="p-2 rounded text-zinc-400 hover:text-white transition-colors"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  )
}
