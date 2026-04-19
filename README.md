# DataForge

A full-stack ML dataset preparation workbench: import CSV/XLSX, inspect, clean,
engineer, encode, split, analyze correlations, scale, PCA, and export — all
backed by a snapshot-based lineage system so every operation is reversible.

## Stack

- **Frontend:** Next.js 14 (App Router) + Tailwind CSS
- **Backend:** Next.js API routes proxying to FastAPI (port 8000)
- **Data ops:** Python 3.11 + FastAPI + Pandas + scikit-learn + SciPy
- **DB & storage:** Supabase (PostgreSQL + Storage)
- **State:** Zustand
- **Viewer:** AG Grid (Excel-like)
- **Charts:** Recharts
- **Drag/resize:** react-rnd
- **Fonts:** Geist Sans (UI) + Geist Mono (data/code)

## Quick start

### 1. Supabase setup

1. Create a new Supabase project.
2. In the SQL editor, run `supabase/schema.sql`. This creates the `projects`,
   `snapshots`, and `logs` tables and a private `dataforge` storage bucket.
3. From Project Settings → API, copy:
   - `Project URL` → `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
   - `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 2. Env

```bash
cp .env.example .env
# fill in values
```

### 3. Python service

Requires Python 3.11.

```bash
bash scripts/runpy.sh
```

This creates `python/.venv`, installs dependencies, and starts FastAPI at
`http://localhost:8000`.

### 4. Next.js

```bash
npm install
npm run dev
# open http://localhost:3000
```

Or run both together:

```bash
npm run dev:all
```

## Architecture

```
Browser (Next.js) ──── /api/* ────▶ Next.js API routes ──── /proxy/* ────▶ FastAPI :8000
                           │                                        │
                           └──── Supabase (projects/snapshots) ─────┘
                                         │
                                  Supabase Storage (parquet)
```

Every data operation flows through FastAPI, which:

1. loads the current snapshot's parquet from Storage
2. performs a pandas/sklearn transform
3. writes a **new** parquet to Storage
4. creates a new `snapshots` row (auto-named `v2_dropped_nulls`, …)
5. appends a `logs` row with operation + parameters + columns affected

Train/test splits label the origin snapshot `SPLIT ORIGIN` and create two child
snapshots with `split_type='train'|'test'`. Sections 7–9 transform them
separately and keep them linked through the store.

## The 10 sections

| § | Name | Backend |
|---|----------------------------------|----------------------|
| 1 | Initial Data Inspection | `POST /inspect` |
| 2 | Fix Missing & Invalid Data | `POST /missing` |
| 3 | Outliers | `POST /outliers/*` |
| 4 | Feature Engineering | `POST /engineer/*` |
| 5 | Encode Categorical Variables | `POST /encode` |
| 6 | Train/Test Split | `POST /split` |
| 7 | Find Relationships Between Feat. | `POST /relationships/*` |
| 8 | Z-score / Scale | `POST /scale` |
| 9 | PCA | `POST /pca` |
| 10 | Export (CSV/XLSX/ZIP) | `POST /export` |

## Project structure

```
dataforge/
├── app/                 # Next.js App Router
├── components/          # UI, toolbar, viewer, panel, charts
├── lib/                 # supabase clients, api wrapper, hooks
├── store/               # Zustand store
├── python/              # FastAPI service
│   ├── main.py
│   ├── routers/         # one per section + ingest/preview/logs/snapshots
│   └── services/        # dataframe, snapshot, log
├── supabase/schema.sql  # database schema + storage bucket
└── scripts/             # runpy.sh, runall.sh
```

## Notes

- CSV/XLSX uploads in the browser are base64-encoded and parsed server-side,
  then forwarded to FastAPI's `POST /ingest/csv`, which writes a parquet blob
  to Supabase Storage and returns a `storage_path`.
- The FastAPI service uses Supabase's Python SDK with the **service role** key,
  so it bypasses RLS. Do not expose this service to untrusted networks.
- The AG Grid preview shows up to 2000 rows; the underlying snapshot can be
  arbitrarily large.
- PCA and scaling respect train/test lineage: fit on train, transform both.
