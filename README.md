# CityVoice

Plateforme civique de signalement et suivi des problèmes urbains pour Lomé, Togo.  
Challenge Smart Junior Entreprises 2026 — Money Vibes Group.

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

## License

MIT — Money Vibes Group, 2026
