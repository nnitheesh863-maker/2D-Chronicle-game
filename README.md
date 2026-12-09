# Chronicle Commutator (G1665)

*A living medieval manuscript. A mechanical mystery. A race against spreading ink.*

**Chronicle Commutator** is a mobile-first 9:16 adventure puzzle game set inside an illuminated Renaissance engineering folio. You play as the **Chronicle Tinkerer**, flipping brass brush contacts to route glowing direct current through copper rotors, riding 90-degree clockwise gravity shifts every five actions, and banishing creeping Ink Wraiths before marginalia ink consumes the page.

---

## Highlights & Visual Experience

- **3D Celestial Seal Loading Page:** Opens with an extruded 3D 8-point golden star seal, 12-tooth copper gear, glowing prism keystone halo, and 8 orbiting rune gems (Three.js WebGL with a matching 3D perspective fallback when offline).
- **3D-Shaded Manuscript Graphics:** Every gear, brush contact, turbine rotor, gravity slider, seal medallion, and character features layered metallic gradients, directional cast shadows, specular bevel rims, corner candlelight, floating runes, dynamic Gravity Compass Rose, and crackling plasma arcs.
- **Chapter & Star Counters:** Live completion tracking (`Completed: X / 5 Chapters · ★ Y / 15`) across the Main Menu and Select Chapter screens.
- **Arrow-Guided "How to Play":** Chapter 1 and the *Launch Arrow-Guided Practice* mode render a live animated arrow over the exact next contact to tap and flip, paired with a visual arrow-flow chart in the Manuscript Guide.
- **Vibrant, Intentional Color Harmony:** Warm parchment, royal indigo, emerald crystal, polished copper, 24k gold, cyan plasma, and crimson ink hazards designed for clear silhouettes and high contrast on phones and desktops.

---

## Five Playable Chapters

| Chapter | Title | Difficulty | What Awaits You |
|---|---|---|---|
| **1** | **The First Spark** | Easy | Ancient Workshop intro with live guide arrows, 2 contacts, 1 rotor, and Seal I |
| **2** | **The Rotating Archive** | Easy | 2 rotors to synchronize and your first 5-action Gravity Slider bridge |
| **3** | **The Inkbound Labyrinth** | Medium | Linked twin commutators, an emerald Purifier dome, and 2 A\* Ink Wraiths |
| **4** | **The Fractured Chronicle** | Hard | 3 sequential seals (`I → II → III`), 2 Gravity Sliders (`LEFT` & `UP` shifts), tight corridors |
| **5** | **The Last Illumination** | Hard (Final) | Dual Energy Sources, coupled outer-ring commutators, 3 rotors, and golden finale |

---

## Controls

### Mobile (9:16 Portrait Primary)
- **Tap a Brush Contact:** Select it (or purify it immediately if ink-contaminated).
- **Tap Selected Contact or `Flip Contact`:** Rotate 90° clockwise.
- **Tap an Ink Wraith:** Banish it with a Spark Pulse.

### Desktop
- **Left Click:** Select, flip, purify, or banish.
- **`Space`:** Flip the selected contact.
- **`Arrow Keys`:** Move selection across contacts.
- **`R`:** Restart the current chapter.
- **`Esc`:** Pause or resume.

---

## Project Layout

```text
Chronicle-game/
├── api/         # Root Vercel Serverless Function entrypoint
├── backend/     # Node.js, Express, Socket.IO, native MongoDB driver
├── frontend/    # HTML5, CSS3, Vanilla ES6+ JS, Three.js + Canvas 2D engine
├── package.json # Root build and test scripts
├── vercel.json  # Unified root Vercel configuration
└── README.md    # Project guide
```

---

## Quick Start (Local Development)

### 1. Start the Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
The Express + Socket.IO server runs on `http://localhost:4000` (health check at `/api/health`).
If `MONGODB_URI` is left blank locally, the backend uses a clean in-memory fallback store automatically. If using MongoDB Atlas, run `npm run init-indexes` once to create ESR compound indexes.

### 2. Start the Frontend
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` (or toggle mobile view at `390×844` in browser DevTools). Single-player progress also saves in `localStorage`, so all five chapters stay playable even offline.

---

## Running Tests & Production Build

From the repository root:
```bash
npm run build
npm test
```
- **Frontend suite (`frontend/tests/verify-game.mjs`):** Verifies the 5-action clockwise gravity cycle, A\* optimality vs. Dijkstra across 50 random grids, priority-truncated steering, arrow tutorial progression, and deterministic solvability of all 5 chapters.
- **Backend suite (`backend/tests/api.test.js`):** Verifies server-authoritative scoring, star thresholds, and run validation.

---

## Deploying to Vercel

1. Import `Chronicle-game` into Vercel with **Root Directory** set to `.` (repository root).
2. Add your environment variables in Vercel Project Settings:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `MONGODB_DB_NAME=chronicle_commutator`
   - `JWT_SECRET=<32+ character random secret>`
   - `CLIENT_ORIGIN=https://your-app.vercel.app,https://*.vercel.app`
3. Deploy — [vercel.json](./vercel.json) installs `backend/` dependencies, builds `frontend/dist/`, and routes `/api/*` to [api/index.js](./api/index.js) on the same domain.

> **Why Socket.IO switches automatically on Vercel:** Vercel Serverless Functions are stateless and do not keep long-lived WebSocket connections open across invocations. When running on Vercel (`VERCEL=1`), `/api/health` advertises `socketMode: "rest-polling-fallback"` and the frontend switches seamlessly to `/api/realm/pulse` without WebSocket errors. Locally, full Socket.IO WebSockets run automatically.
