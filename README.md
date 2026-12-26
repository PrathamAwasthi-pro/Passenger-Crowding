# PassengerLens India

Real-time people count and crowd density tracker across Indian **airports**, **metro systems**, **railways**, and **GTFS city bus networks**, plus an international transit hub view — built as a responsive web app, offline-capable PWA, and Capacitor Android app.

---

## Features

### Live Transit Monitoring & Maps
- **Multi-Modal Coverage:** Track crowd levels, active passenger counts, zone densities, and departure boards across Indian metro networks, railway stations, airports (with live OpenSky ADS-B aircraft nearby), GTFS bus feeds (including custom `.zip` GTFS uploads), and international hubs.
- **2D & 3D Interactive Maps:** Switch between **Leaflet 2D** and **MapLibre GL 3D** perspective views with street-level buildings, metro/rail corridors, airports, bus networks, OpenStreetMap station geometry, and dynamic crowd coloring.
- **Live Crowd Heatmaps & 24-Hour Time-Lapse:** Radial heatmap overlays on 2D and 3D maps paired with an interactive 24-hour demand scrubber, Play/Pause animation (`1x` / `2x`), **Live Now** reset, and heatmap toggle.
- **Crowd & Delay Scenario Controls:** Test Quiet Hours, Rush Hour, and Delay scenarios with real-time recalculation across maps, charts, and schedules.
- **Multi-Language & Voice Summary:** Built-in language selector and spoken readout for the currently selected hub.
- **Dark, Light & System Themes:** Dual-theme interface persisted locally.

### Commuter Toolkit
- **Smart Trip Planner:** Compare **Fastest**, **Least Crowded**, and **Balanced** multi-modal routes with total time, wait time, crowd load %, transfers, INR fare estimate, best departure window, and saved-route recall.
- **Near-Me GPS Discovery & Geofenced Alerts:** Sort nearest hubs by Haversine distance using browser geolocation (with city-center fallbacks), configurable geofence radius, alert thresholds, and in-app/browser notifications.
- **Multi-City Hub Comparison:** Side-by-side comparison of up to 3 hubs (crowd %, estimated wait, best coach/lane, peak hours, starting fare, and accessibility).
- **Fare & Pass Calculator:** Break-even comparison for single/smart-card trips vs. daily, weekly, and monthly passes across metro, suburban rail, and city bus.
- **Platform, Coach & Gate Guidance:** Metro/rail coach loads (`C1`–`C8` / `SL1`–`LD`), airport security lanes & DigiYatra wait times, and bus bays highlighting the quietest recommended option.
- **Parking, Feeder & Last-Mile Access:** Estimated park-and-ride occupancy, two-wheeler/EV bays, prepaid auto/e-rickshaw waits, cab pickups, bike docks, and electric feeder bus loads.
- **Interactive Multi-City Station Floorplans:** Multi-level schematics for **Delhi, Mumbai, Bengaluru, Chennai, Kolkata, and Hyderabad** interchanges with clickable lifts, washrooms, help desks, exits, and quiet zones.
- **Accessibility & Commuter Comfort:** Filterable view (**All**, **Step-Free**, **Comfort**, **Safety**) with AC vs. Non-AC crowding comparison, elevator/escalator status, tactile/audio guidance, and peak-hour safety notes.
- **Smart Departure Reminders & Daily Commute Digest:** Schedule daily morning/evening crowd nudges with live commute digest summaries and browser/in-app alert triggers.
- **Festival, Match & Disruption Calendar:** Upcoming Indian festivals, matches, concerts, monsoons, and maintenance advisories with a dismissible **live disruption banner** and an **Apply event boost to forecasts** toggle that adjusts crowd percentages and delays app-wide.
- **Crowdsourced Check-Ins with Tags & Confidence Scores:** Submit live rider reports (`quiet`, `busy`, `packed`) with quick reason tags (*Gate queue*, *Platform jam*, *Lift down*, *AC issue*, *Clear exit*, *Delayed*), confirm/upvote existing reports, and view freshness-based confidence scores.
- **QR Code & Deep-Link Sharing:** Generate a scannable QR code and shareable link (`city`, `hub`, `iata`, `tab`) that opens directly to that exact view.
- **Carbon, Money & Time Saved Tracker:** Estimate CO₂ saved, INR saved vs. solo driving, and peak-crowd minutes avoided across logged trips, saved routes, and check-ins.

### Profile & Local Storage
- **Commuter Profile & Backup:** Manage display name, home city, default alert threshold, geofence radius, pinned hubs, saved commutes, departure reminders, and check-in history.
- **Privacy & Persistence:** All personal profile data is stored locally in `localStorage` with one-click **JSON Export / Import Backup** and reset controls. Shared rider check-in reports are synced through `/api/reports` on the Express backend.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Maps & Visualization:** Leaflet, MapLibre GL (3D extruded buildings & heatmap layer), OpenStreetMap / Overpass API
- **Backend:** Express 4 (Node.js ESM), TypeScript (`tsx` in dev, `node server.ts` in production)
- **Utilities:** `qrcode` (QR sharing), `jszip` (GTFS archive parsing), `vite-plugin-pwa` (service worker & Workbox caching)
- **Mobile:** Capacitor 7 (Android project in `/android/`)

---

## Getting Started

### Prerequisites
- Node.js 22+
- npm

### Installation
```bash
npm install
```

### Environment Variables
Copy `.env.example` to `.env` (or configure secrets in your hosting environment):

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-side key for Gemini-powered features. |
| `RAILRADAR_API_KEY` | Optional | Server-side key for live Indian Railways tracking via RailRadar. Without it, the app falls back to estimated timetables. |
| `APP_URL` | Optional | Public URL where the app is hosted. |
| `CORS_ALLOWED_ORIGINS` | Optional | Comma-separated extra origins allowed to access `/api/*`. Same-origin and Capacitor origins are permitted automatically. |

### Run in Development
```bash
npm run dev
```
The server starts on **http://localhost:3000** (Express + Vite middleware mode).

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server on port 3000 via `tsx server.ts`. |
| `npm run build` | Build production frontend assets into `dist/`. |
| `npm run start` | Run production Express server via `node server.ts`. |
| `npm run preview` | Preview the built frontend with Vite. |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`). |
| `npm run android:sync` | Build web assets and sync into the Capacitor Android project. |
| `npm run clean` | Remove build artifacts (`dist`, `server.js`). |

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Basic server health check. |
| `GET` | `/api/railradar/status` | Returns whether `RAILRADAR_API_KEY` is configured. |
| `GET` | `/api/railradar/trains/:trainNumber/live` | Proxies live train tracking data from RailRadar. |
| `GET` | `/api/railradar/stations/:stationCode/trains` | Proxies live station departure board from RailRadar. |
| `GET` | `/api/reports?targetKey=...` | Fetches community check-in reports and computed confidence score for a hub. |
| `POST` | `/api/reports` | Submits a crowd report (`targetKey`, `targetLabel`, `level`, optional `note` and validated `tags`). |
| `POST` | `/api/reports/:id/confirm` | Increments the confirmation/upvote count for an existing report. |

`/api/*` enforces strict origin security via `server/originSecurity.ts`, including DNS/IPv4/IPv6 origin validation, `nosniff`, and referrer policies.

---

## PWA & Offline Caching

- Centralized Workbox cache policies, runtime caching rules, and service worker update timings live in `src/utils/cacheConfig.ts`.
- `src/utils/cacheManager.ts` handles dynamic cache pruning and tiered storage quota management while keeping non-GET API requests uncached.
- Can be installed directly from Chrome/Edge/Android as a standalone Progressive Web App.

---

## Android App Build

A pre-configured Capacitor Android project (`com.passengerlens.india`) is included in `/android/` with a GitHub Actions workflow in `.github/workflows/build-android-apk.yml`.

See [ANDROID_BUILD.md](./ANDROID_BUILD.md) for:
1. One-click cloud APK builds via GitHub Actions
2. Local builds in Android Studio (`npm run android:sync && npx cap open android`)
3. Instant PWA installation on Android Chrome

---

## Project Structure

```text
├── server.ts                  # Express server, API routes, RailRadar proxy & reports store
├── server/
│   └── originSecurity.ts      # Strict CORS origin validation & security headers
├── src/
│   ├── App.tsx                # Main application shell, state & Commuter Toolkit tabs
│   ├── components/            # Maps, workbenches, toolkit panels, modals & PWA UI
│   ├── data/
│   │   ├── transitData.ts     # Cities, hubs, airports, GTFS catalog & station presets
│   │   ├── metroRailNetwork.ts# Metro & railway line definitions
│   │   ├── commuterFeatures.ts# Time-lapse, calendar, trip planner, GPS, coach & comfort
│   │   └── commuterInsights.ts# Comparison, fares, last-mile, floorplans & eco impact
│   ├── i18n/                  # Multilingual UI strings & speech support
│   └── utils/
│       ├── cacheConfig.ts     # Centralized PWA/Workbox cache config & timings
│       ├── cacheManager.ts    # Quota-aware cache maintenance
│       ├── crowdMath.ts       # Headcount, density & schedule math
│       ├── mapViews.ts        # Basemap tile styles & 3D perspective helpers
│       └── profileStorage.ts  # Local profile, reminders & JSON backup/restore
├── android/                   # Capacitor Android project
├── .github/workflows/         # Automated Android APK CI workflow
└── vite.config.ts             # Vite & PWA configuration
```
