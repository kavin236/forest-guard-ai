# FORESTGUARD AI — Advanced Forest Management System

An integrated, full-stack forest management, intelligence, surveillance, wildlife conservation, emergency response, and communication platform built by preserving and upgrading the original `FOREST GUARD AI.html` prototype.

## Quick Start

Local only:
```bash
cd C:\Users\kavin\.gemini\antigravity\scratch\forest-guard-ai
npm start
```
Or double-click `start-forestguard.bat` on Windows, then open **http://127.0.0.1:3400**.

Worldwide HTTPS link (opens on any mobile phone or laptop anywhere):
```powershell
powershell -ExecutionPolicy Bypass -File .\start-worldwide.ps1
```
Or double-click `start-worldwide.bat` on Windows to start the server and generate a public `https://*.trycloudflare.com` link.

24/7 Cloud Hosting:
Deploy directly on Render using the included `render.yaml` or Docker using `Dockerfile`.

Run automated backend tests:
```bash
npm test
```

## Demo Access Credentials

| Role | Badge ID | PIN |
| :--- | :--- | :--- |
| Forest Department Administrator | `ADM-001` | `admin123` |
| Senior Forest Officer | `FO-101` | `officer123` |
| Subordinate Forest Officer | `SFO-201`, `SFO-202`, `SFO-203` | `ranger123` |
| Patrol Team | `PT-301` | `patrol123` |

## Live Integrations vs. Simulated Demonstrations

- **Live Integrations:**
  - **Leaflet + OpenStreetMap / Esri Satellite** interactive GIS map (`public/js/live-map.js`).
  - **TensorFlow.js + COCO-SSD** real browser neural object detection on uploaded photos/videos and live webcam (`public/js/ai-surveillance.js`), paired with real pixel-spectrum canopy/flame heuristics and optional custom REST AI endpoint integration.
  - **Permissioned Browser Geolocation API** (`navigator.geolocation`) for real subordinate officer patrol tracking (`public/js/subordinate-dashboard.js`).
  - **Open-Meteo API** optional real-time reserve weather fetch (`GET /api/weather/live`).
  - **Node.js REST API + JSON Persistence** (`server.js` -> `data/forestguard-db.json`) with automatic `localStorage` fallback.
- **Clearly Labeled Simulated Demonstrations:**
  - The 5-zone / 50-station telemetry overlay, historical 12-month analytics baseline, preset Watchtower/Drone feeds, and simulated patrol waypoints are explicitly badged as **Simulated Demo** and never misrepresented as live field sensors or AI outputs.
