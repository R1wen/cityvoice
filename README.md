# CityVoice ( En cours )

Plateforme civique de signalement et suivi des problèmes urbains pour Lomé, Togo.  
Challenge Smart Junior Entreprises 2026 - Money Vibes Group.

## Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Frontend  | Next.js 16, React 19, TypeScript, Tailwind v4   |
| Backend   | FastAPI, SQLAlchemy (async), asyncpg            |
| Database  | PostgreSQL + PostGIS (Neon)                     |
| Maps      | Leaflet + react-leaflet                         |
| AI        | Google Gemini 1.5 Flash                         |
| Email     | Resend                                          |
| Deploy    | Vercel (frontend + backend serverless)          |

## Getting started

### Prerequisites
- Node.js 20+
- Python 3.10+
- PostgreSQL with PostGIS extension

### Frontend

```bash
cd frontend
npm install
cp ../.env.example .env.local   # fill in NEXT_PUBLIC_API_URL
npm run dev                      # http://localhost:3000
```

### Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Mac/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env          # fill in DATABASE_URL, GEMINI_API_KEY, RESEND_API_KEY
uvicorn app.main:app --reload --port 8000
```

API docs available at `http://localhost:8000/docs`.

## Environment variables

See `.env.example` at the project root for all required variables.

## PWA icons

Place icon files before deploying:
- `frontend/public/icons/icon-192x192.png`
- `frontend/public/icons/icon-512x512.png`

These are required for the PWA install prompt.

## Project structure

```
cityvoice/
├── frontend/                  Next.js 16 + Tailwind v4
│   ├── app/                   App Router pages + layouts
│   ├── components/
│   │   ├── ui/                Primitive UI components
│   │   └── map/               Leaflet map components
│   └── lib/                   Utilities (cn, api client, etc.)
├── backend/                   FastAPI
│   ├── app/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/          AI + email integration stubs
│   └── requirements.txt
└── .env.example
```

## Déploiement

### ÉTAPE 1 — Prérequis (comptes à créer)

| Service | URL | Action |
|---------|-----|--------|
| Neon | neon.tech | Créer projet → activer extension PostGIS → copier `DATABASE_URL` |
| Google AI Studio | aistudio.google.com | Créer clé API → copier `GEMINI_API_KEY` |
| Resend | resend.com | Créer clé API → copier `RESEND_API_KEY` |
| UploadThing | uploadthing.com | Copier `UPLOADTHING_TOKEN` |
| Railway | railway.app | Connecter compte GitHub |
| Vercel | vercel.com | Connecter compte GitHub |

### ÉTAPE 2 — Déployer le backend sur Railway

1. **New Project → Deploy from GitHub** → sélectionner ce repo → dossier `/backend`
2. Ajouter les variables d'environnement dans Railway :
   ```
   DATABASE_URL=postgresql://...
   GEMINI_API_KEY=...
   RESEND_API_KEY=...
   UPLOADTHING_TOKEN=eyJ...
   JWT_SECRET_KEY=...
   FRONTEND_URL=https://[ton-projet].vercel.app
   ```
3. Après déploiement, noter l'URL Railway (ex: `cityvoice-api.railway.app`)

### ÉTAPE 3 — Lancer les migrations base de données

Via Railway Shell ou en local (avec les variables d'env chargées) :

```bash
cd backend
alembic upgrade head
```

### ÉTAPE 4 — Seed des données de démonstration

```bash
cd backend
python -m app.seed
```

Insère 5 agents demo (`agent1@cityvoice.tg` … `agent5@cityvoice.tg`) et 15 signalements répartis sur les 30 derniers jours.

Login agent : email en base + n'importe quel password (auth MVP).

### ÉTAPE 5 — Déployer le frontend sur Vercel

1. **New Project → Import depuis GitHub** → dossier `/frontend`
2. Ajouter variable d'environnement dans Vercel :
   ```
   NEXT_PUBLIC_API_URL=https://[ton-url].railway.app
   ```
3. **Deploy**

### ÉTAPE 6 — Vérification

```bash
curl https://[ton-url].railway.app/
# → {"status": "CityVoice API v1.0", "city": "Lomé, Togo"}

curl https://[ton-url].railway.app/api/health
# → {"status": "ok"}
```

Swagger UI : `https://[ton-url].railway.app/docs`

---

## License

MIT — Money Vibes Group, 2026
