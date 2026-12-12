# FORESTGUARD AI — Forest Management & Intelligence Network

An integrated forest monitoring, wildfire early-warning, wildlife protection, emergency response, and resilient communication web platform built by preserving and expanding the original `FOREST GUARD AI.html` prototype.

## Live Public Website (GitHub Pages)

- **Public URL:** https://kavin236.github.io/forest-guard-ai/
- **Repository:** https://github.com/kavin236/forest-guard-ai

### What Works Live in the Public GitHub Pages Version
- **All 10 Interactive Views:** Overview & Lab, Forest Officer Dashboard, Subordinate Officer Portal, AI Forest Surveillance, Live Forest Map, Wildlife Protection, Emergency Response, Analytics, Comms Hub, and Admin & Site Builder.
- **Leaflet + OpenStreetMap / Satellite GIS Map:** Interactive 5-zone reserve boundaries, 50 sensor station markers, patrol tracks, wildlife sightings, and permissioned browser Geolocation GPS.
- **TensorFlow.js + COCO-SSD AI Surveillance:** Real client-side neural object detection and local pixel-spectrum heuristics on uploaded photos/videos and live webcam feeds, alongside clearly badged simulated camera/drone demo scenarios.
- **Live Open-Meteo Weather:** Direct browser-side real-time weather fetch for reserve coordinates (`https://api.open-meteo.com/`).
- **Tamil & Multi-Language Alert Preview:** Built-in alerts in English, Tamil (`தமிழ்`), Hindi, Malayalam, Kannada, and Telugu.
- **Browser-Local Demo Persistence:** Changes made in the public static site are stored in the visitor's own browser (`localStorage`) with JSON backup export/import.

### Static Hosting Limitations (GitHub Pages)
GitHub Pages hosts static HTML/CSS/JS files only and cannot run the Node.js backend server (`server.js`):
- Updates made on one device in the public GitHub Pages site stay local to that browser (`localStorage`) rather than syncing across multiple users' devices.
- Server-enforced officer PIN authentication is disabled in static mode; the **1-Click Role Preview** switches dashboard views locally for exploration without exposing credentials.

---

## Automatic Deployment (GitHub Actions)

Every push to the `main` branch automatically triggers [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml):
1. Runs automated tests (`npm test`).
2. Builds the static production bundle into `dist/` (`npm run build` via [scripts/build-pages.js](scripts/build-pages.js)), stripping any private credentials from seed data and fixing paths for static hosting.
3. Deploys `dist/` directly to GitHub Pages.

---

## How to Update & Maintain This Website

1. Edit UI files in `public/` (`public/index.html`, `public/css/styles.css`, `public/js/*.js`) or default reserve seed data in `src/seed.js`.
2. Verify tests and the static GitHub Pages build locally:
   ```bash
   npm test
   npm run build
   ```
3. Commit and push to `main`:
   ```bash
   git add -A
   git commit -m "Update ForestGuard AI"
   git push origin main
   ```
4. Wait ~1 minute for the **Test, Build and Deploy FORESTGUARD AI to GitHub Pages** GitHub Action to complete and refresh https://kavin236.github.io/forest-guard-ai/.

---

## Running the Full Local Node.js Server (Optional)

If you want shared multi-user JSON file persistence (`data/forestguard-db.json`) and server-side PIN login locally:

```bash
npm install
npm start
```

Then open **http://127.0.0.1:3400**.
