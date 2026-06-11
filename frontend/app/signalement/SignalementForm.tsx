'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Construction, Droplets, Zap, Trash2, Shield, MoreHorizontal, MapPin, Upload, X, ChevronRight, ChevronLeft, Loader2 } from 'lucide-react'
import LeafletMapWrapper from '@/components/map/LeafletMapWrapper'
import { createSignalement } from '@/lib/api'

type Categorie = 'route' | 'eau' | 'electricite' | 'dechets' | 'securite' | 'autre'

const CATEGORIES: { key: Categorie; label: string; icon: React.ReactNode; placeholder: string }[] = [
  { key: 'route', label: 'Voirie & Routes', icon: <Construction size={20} />, placeholder: 'Ex : Nid de poule sur l\'Avenue du 24 Janvier, route impraticable...' },
  { key: 'eau', label: 'Eau & Assainissement', icon: <Droplets size={20} />, placeholder: 'Ex : Fuite d\'eau, canalisation bouchée, inondation...' },
  { key: 'electricite', label: 'Électricité', icon: <Zap size={20} />, placeholder: 'Ex : Lampadaire en panne, câble électrique dangereux...' },
  { key: 'dechets', label: 'Déchets', icon: <Trash2 size={20} />, placeholder: 'Ex : Dépôt sauvage, poubelles non collectées...' },
  { key: 'securite', label: 'Sécurité', icon: <Shield size={20} />, placeholder: 'Ex : Zone dangereuse, éclairage insuffisant la nuit...' },
  { key: 'autre', label: 'Autre', icon: <MoreHorizontal size={20} />, placeholder: 'Décrivez le problème que vous souhaitez signaler...' },
]

const LOME_LAT = 6.1375
const LOME_LNG = 1.2123

function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, 800 / Math.max(img.width, img.height))
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) { resolve(file); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((b) => b ? resolve(b) : reject(new Error('Compression échouée')), 'image/jpeg', 0.8)
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { 'Accept-Language': 'fr' } }
    )
    const data = await res.json()
    return data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
  }
}

export default function SignalementForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialCategorie = (searchParams.get('categorie') as Categorie) ?? null

  const [step, setStep] = useState(1)
  const [categorie, setCategorie] = useState<Categorie | null>(initialCategorie)
  const [description, setDescription] = useState('')
  const [lat, setLat] = useState(LOME_LAT)
  const [lng, setLng] = useState(LOME_LNG)
  const [adresse, setAdresse] = useState('')
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [anonyme, setAnonyme] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedCat = CATEGORIES.find((c) => c.key === categorie)

  const handleGPS = useCallback(async () => {
    if (!navigator.geolocation) { setGpsError('Géolocalisation non disponible'); return }
    setGpsLoading(true)
    setGpsError('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        setLat(latitude)
        setLng(longitude)
        const addr = await reverseGeocode(latitude, longitude)
        setAdresse(addr)
        setGpsLoading(false)
      },
      () => {
        setGpsError('Position non accessible. Placez le marqueur manuellement.')
        setGpsLoading(false)
      },
      { timeout: 10000 }
    )
  }, [])

  const handleMapPositionChange = useCallback(async (newLat: number, newLng: number) => {
    setLat(newLat)
    setLng(newLng)
    const addr = await reverseGeocode(newLat, newLng)
    setAdresse(addr)
  }, [])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return
    setPhotoFile(file)
    const url = URL.createObjectURL(file)
    setPhotoPreview(url)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  useEffect(() => {
    return () => { if (photoPreview) URL.revokeObjectURL(photoPreview) }
  }, [photoPreview])

  const canProceedStep1 = categorie !== null && description.trim().length >= 10

  const handleSubmit = async () => {
    if (!categorie) return
    setSubmitting(true)
    setSubmitError('')

    try {
      const fd = new FormData()
      fd.append('categorie', categorie)
      fd.append('description', description)
      fd.append('latitude', String(lat))
      fd.append('longitude', String(lng))
      if (adresse) fd.append('adresse_approximative', adresse)
      if (email && !anonyme) fd.append('email_citoyen', email)

      if (photoFile) {
        const compressed = await compressImage(photoFile)
        fd.append('photo', compressed, 'photo.jpg')
      }

      const result = await createSignalement(fd)
      router.push(`/signalement/confirmation/${result.numero_ticket}`)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erreur lors de l\'envoi')
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto">
      {/* Stepper */}
      <div className="flex items-center gap-2 mb-10">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
              s === step ? 'bg-white text-black' :
              s < step ? 'bg-zinc-700 text-zinc-300' :
              'bg-zinc-900 text-zinc-600 border border-zinc-800'
            }`}>
              {s}
            </div>
            {s < 3 && <div className={`flex-1 h-px w-8 ${s < step ? 'bg-zinc-700' : 'bg-zinc-900'}`} />}
          </div>
        ))}
        <span className="ml-2 text-xs text-zinc-500">
          {step === 1 ? 'Que se passe-t-il ?' : step === 2 ? 'Où ?' : 'Photo & Contact'}
        </span>
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="flex flex-col gap-6">
          <h1 className="text-2xl font-light text-white">Que se passe-t-il ?</h1>

          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setCategorie(cat.key)}
                className={`flex items-center gap-3 p-4 rounded-lg border text-left transition-colors ${
                  categorie === cat.key
                    ? 'border-zinc-500 bg-zinc-800 text-white'
                    : 'border-zinc-800 bg-surface text-zinc-400 hover:border-zinc-700'
                }`}
              >
                {cat.icon}
                <span className="text-sm">{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm text-zinc-400">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={selectedCat?.placeholder ?? 'Décrivez le problème...'}
              rows={4}
              className="w-full px-4 py-3 rounded-lg border border-zinc-800 bg-surface text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 resize-none"
            />
            <span className="text-xs text-zinc-600">{description.length} / min. 10 caractères</span>
          </div>

          <button
            disabled={!canProceedStep1}
            onClick={() => setStep(2)}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-white text-black text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed hover:bg-zinc-100 transition-colors"
          >
            Continuer <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div className="flex flex-col gap-6">
          <h1 className="text-2xl font-light text-white">Où se trouve le problème ?</h1>

          <button
            onClick={handleGPS}
            disabled={gpsLoading}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-lg border border-zinc-700 text-white text-sm hover:border-zinc-500 transition-colors disabled:opacity-50"
          >
            {gpsLoading ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
            {gpsLoading ? 'Localisation...' : 'Utiliser ma position GPS'}
          </button>

          {gpsError && <p className="text-xs text-red-400">{gpsError}</p>}

          <LeafletMapWrapper lat={lat} lng={lng} onPositionChange={handleMapPositionChange} />

          <div className="flex flex-col gap-2">
            <label className="text-sm text-zinc-400">Adresse</label>
            <input
              type="text"
              value={adresse}
              onChange={(e) => setAdresse(e.target.value)}
              placeholder="Ex : Avenue du 24 Janvier, Lomé"
              className="w-full px-4 py-3 rounded-lg border border-zinc-800 bg-surface text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-2 px-4 py-3 rounded-lg border border-zinc-800 text-zinc-400 text-sm hover:border-zinc-700 transition-colors"
            >
              <ChevronLeft size={16} /> Retour
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-white text-black text-sm font-medium hover:bg-zinc-100 transition-colors"
            >
              Continuer <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div className="flex flex-col gap-6">
          <h1 className="text-2xl font-light text-white">Photo & Contact</h1>

          <div className="flex flex-col gap-2">
            <label className="text-sm text-zinc-400">Photo <span className="text-zinc-600">(optionnel)</span></label>
            {photoPreview ? (
              <div className="relative rounded-lg overflow-hidden border border-zinc-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoPreview} alt="Aperçu" className="w-full h-48 object-cover" />
                <button
                  onClick={() => { setPhotoFile(null); setPhotoPreview(null) }}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-black transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center gap-3 h-36 rounded-lg border-2 border-dashed cursor-pointer transition-colors ${
                  isDragging ? 'border-zinc-500 bg-zinc-900' : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <Upload size={20} className="text-zinc-500" />
                <span className="text-sm text-zinc-500">Glisser une photo ou cliquer</span>
                <span className="text-xs text-zinc-700">JPG, PNG — compressée automatiquement</span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm text-zinc-400">
              Email <span className="text-zinc-600">(optionnel — pour recevoir les mises à jour)</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={anonyme}
              placeholder="votre@email.com"
              className="w-full px-4 py-3 rounded-lg border border-zinc-800 bg-surface text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 disabled:opacity-30"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={anonyme}
              onChange={(e) => { setAnonyme(e.target.checked); if (e.target.checked) setEmail('') }}
              className="w-4 h-4 rounded border-zinc-700 bg-zinc-900 accent-white"
            />
            <span className="text-sm text-zinc-400">Je souhaite rester anonyme</span>
          </label>

          {submitError && (
            <p className="text-sm text-red-400 p-3 rounded-lg bg-red-950/50 border border-red-900">
              {submitError}
            </p>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              className="flex items-center gap-2 px-4 py-3 rounded-lg border border-zinc-800 text-zinc-400 text-sm hover:border-zinc-700 transition-colors"
            >
              <ChevronLeft size={16} /> Retour
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-white text-black text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-zinc-100 transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  L&apos;IA analyse votre signalement...
                </>
              ) : (
                'Envoyer le signalement'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
