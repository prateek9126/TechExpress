# PawRakshak AI Command Center

**Stray Animal Population Management and Zoonotic Risk Surveillance System** for Urban Local Bodies (ULBs) across **Odisha** (Bhubaneswar, Cuttack, Puri, Sambalpur, and Rourkela).

Built with a government operational command center UI, **HTML / CSS / Vanilla JavaScript**, **Node.js + Express.js**, and **atomic local JSON file persistence** (`node:fs/promises`) — requiring **no external database installation**.

---

## Key Features

1. **Operational Overview (`index.html`)** — 10-metric command KPI strip, embedded Leaflet OpenStreetMap street map centered on Bhubaneswar (zoom 14), Chart.js vaccination & 3/6/12-month population forecast charts, recent complaints, operational alerts, upcoming vaccinations, and recent AI verification results.
2. **QR-Based Animal Registry (`registry.html`)** — 5 registry KPI cards, searchable/filterable animal ledger (City, Ward, Vaccination, Sterilization), authorized veterinarian animal registration (`OD-BMC-00001` ID series), and physical QR collar tag download/print.
3. **QR Passport & Scanner (`passport.html`)** — Two-column Digital Animal Passport with `qrcode`-generated collar QR codes, `html5-qrcode` camera & image file scanning, lost/damaged QR tag replacement with redirect history, veterinarian-only medical record updates, citizen safety warning, **Report Injury or Illness** workflow, and voluntary sighting location map.
4. **GIS Surveillance & Disease Risk Heatmap (`gis-surveillance.html`)** — Light street-level OpenStreetMap with `Leaflet.markercluster`, 7 color-coded marker types (Vaccinated, Vax Due, Unknown, Bite Incident, Suspected Disease, Vet Centre, Rescue Team), `Leaflet.heat` toggleable risk heatmap, ward priority recommendations, and vaccination/sterilization campaign planner.
5. **AI Verification (`ai-verification.html`)** — 5-step horizontal verification pipeline using client-side **TensorFlow.js COCO-SSD** for real dog/cat bounding-box detection and 24-dim canvas cosine feature similarity matching against registered animals (clearly marked experimental; AI does not diagnose rabies from images).
6. **Vaccination & Sterilization (`vaccination.html`)** — Veterinarian-restricted ARV dose and ABC surgery logging synced automatically to animal passports.
7. **Rescue Operations & Citizen Reporting (`rescue.html`, `report.html`)** — Incoming complaint queue, Leaflet dispatch map with Haversine squad distance & ETA, Municipal Officer approval controls, incident timeline, and multilingual (English, Hindi, Odia) citizen reporting with optional GPS and Multer image upload.
8. **Predictive Analytics (`analytics.html`)** — Transparent weighted ward-level zoonotic risk scoring (`0.25*Bites + 0.25*Disease + 0.25*VaxGap + 0.15*Density + 0.10*Freq`) and 3/6/12-month OLS statistical population forecasting using Chart.js.
9. **Audit Trail (`audit.html`)** — Searchable, date-range and module-filterable governance ledger with CSV export.

---

## Architecture

```text
TechExpress/
├── package.json
├── server.js                    # Express entry point & static serving
├── vercel.json                  # Vercel frontend static configuration
├── render.yaml                  # Render backend + Persistent Disk blueprint
├── data/                        # Persistent local JSON storage (11 files)
│   ├── users.json
│   ├── animals.json
│   ├── vaccinations.json
│   ├── sterilizations.json
│   ├── complaints.json
│   ├── sightings.json
│   ├── riskReports.json
│   ├── rescueOperations.json
│   ├── notifications.json
│   ├── wards.json
│   └── auditLogs.json
├── src/
│   ├── storage/jsonStore.js     # Per-file serialized promise queue + atomic tmp->rename writes
│   ├── middleware/              # JWT auth, RBAC, Multer uploads, centralized error handler
│   ├── utils/                   # Seed generator, risk model, forecast model, validators, audit logger
│   └── routes/                  # Modular REST API routers
└── public/                      # Frontend static bundle (HTML, CSS, Vanilla JS, assets, uploads)
```

---

## Local Installation & Running

**Prerequisites:** Node.js `v18+` (tested on `v22.18.0`). No database server is required.

```bash
npm install
npm start
```

Open `http://localhost:3000` in your browser. On first boot, all 11 JSON files in `data/` are automatically seeded with clearly labelled `[DEMO]` records.

---

## Demo Credentials (Password for all: `Demo@1234`)

| Role | Email | Permissions |
| :--- | :--- | :--- |
| **Veterinarian** | `vet@pawrakshak.odisha.gov.in` | Register animals, replace QR tags, log vaccinations/sterilizations & medical records |
| **Municipal Officer** | `municipal@pawrakshak.odisha.gov.in` | Approve rescue dispatches, escalate risk zones, plan ward campaigns |
| **NGO Rescue Lead** | `ngo@pawrakshak.odisha.gov.in` | Propose rescue assignments, update mission status (`On Site` / `Completed`) |
| **Command Admin** | `admin@pawrakshak.odisha.gov.in` | Full administrative & oversight permissions |
| **Citizen** | `citizen@pawrakshak.odisha.gov.in` | Submit complaints, voluntary sightings, scan passports |

---

## REST API Documentation

### Health & Auth
- `GET /api/health` — Backend status, uptime, and JSON collection counts.
- `GET /api/auth/demo-accounts` — Lists demo operator accounts (public fields only).
- `POST /api/auth/login` — Authenticates via `bcryptjs` and returns `{ token, user }`.
- `POST /api/auth/register` — Registers a new user with UUID & `bcryptjs` hash.
- `GET /api/auth/me` — Returns current authenticated operator (`Bearer` JWT).

### Animal Registry & QR Passports
- `GET /api/animals/stats` — Returns `{ total, vaccinated, unvaccinated, sterilized, upcomingVaccinations }`.
- `GET /api/animals` — Filterable by `ulb`, `ward`, `abcStatus`, `arvStatus`, `q`.
- `GET /api/animals/:idOrTag` — Resolves active or replaced QR tags; returns animal, `qrDataUrl`, `passportUrl`, and linked clinical logs.
- `GET /api/animals/:idOrTag/qr.png` — Downloads QR code PNG generated by `qrcode`.
- `POST /api/animals` *(Role: `veterinarian`)* — Registers a new animal (`multipart/form-data` with optional `photo`).
- `POST /api/animals/:id/medical-records` *(Role: `veterinarian`)* — Appends clinical history & updates immunization/ABC fields.
- `POST /api/animals/:id/replace-qr` *(Role: `veterinarian`)* — Replaces lost/damaged QR collar tag and archives old ID.

### Clinical, Surveillance, Rescue & Analytics
- `GET /api/vaccinations`, `POST /api/vaccinations` *(Role: `veterinarian`)*
- `GET /api/sterilizations`, `POST /api/sterilizations` *(Role: `veterinarian`)*
- `GET /api/complaints`, `POST /api/complaints` *(optional Multer `photo`, optional GPS)*, `PATCH /api/complaints/:id` *(Staff)*
- `GET /api/sightings`, `POST /api/sightings` *(voluntary location)*, `PATCH /api/sightings/:id` *(Staff)*
- `GET /api/risk-reports`, `POST /api/risk-reports` *(Admin / Municipal / Vet)*
- `GET /api/rescue-operations`, `POST /api/rescue-operations` *(Staff)*, `PATCH /api/rescue-operations/:id/approve` *(Role: `municipal_officer`, `admin`)*, `PATCH /api/rescue-operations/:id` *(Staff)*
- `GET /api/wards`, `POST /api/wards/:id/campaigns`
- `GET /api/gis/resources` — Odisha ULB veterinary centres and rescue team base positions.
- `GET /api/notifications`, `PATCH /api/notifications/:id/read`
- `GET /api/audit-logs` — Filterable by `ulb`, `role`, `module`, `q`, `from`, `to`.
- `GET /api/analytics` — Summary KPIs, transparent ward risk analysis, and 3/6/12-month population forecast.
- `POST /api/ai-verify` — Persists experimental TensorFlow.js COCO-SSD verification results.

---

## Deployment Guide

### Backend on Render (with Persistent Disk)
1. Push this repository to GitHub and create a new **Web Service** (or use `render.yaml` Blueprint) on Render.
2. Build command: `npm install` | Start command: `npm start`.
3. Attach a **Render Persistent Disk** mounted at `/var/data` so JSON files and uploaded images survive restarts.
4. Configure environment variables:
   - `DATA_DIR=/var/data/json`
   - `UPLOAD_DIR=/var/data/uploads`
   - `JWT_SECRET=<strong-random-secret>`
   - `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`

### Frontend on Vercel
1. Deploy the repository to Vercel (uses `vercel.json` with `outputDirectory: "public"`).
2. Point the frontend to your Render backend URL by setting `window.PAWRAKSHAK_API_BASE` or adding a `/api/:path*` rewrite in `vercel.json` to your Render service URL.
