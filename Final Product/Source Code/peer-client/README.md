# Electron + React (Vite) — Run and Build Guide

This app uses Vite for the renderer and Electron for the desktop shell. It’s JavaScript-based (no TypeScript).

## Prerequisites

- Node.js 18+ (recommended LTS)
- npm 9+ (bundled with Node) or compatible package manager

Platform notes:
- macOS: Building `.dmg` on Apple Silicon works out of the box; signing/notarization is optional for local installs.
- Windows: Building `.exe`/NSIS works without code signing; signed builds require a code-signing cert.
- Linux: AppImage is default; on some distros you may need `libX11`, `libxkbfile`, and other standard Electron deps.

## Install

```bash
npm install
```

## Develop (hot reload)

```bash
npm run dev
```

What it does:
- Starts Vite dev server for the renderer
- Launches Electron via the Vite Electron plugin

## Build (production)

- On windows you might have to enable developer mode to avoid signing errors while building (settings->search "developer"->then turn on the developer mode option)
- Might also need to use powershell / admin enabled terminal

```bash
npm run build
```

Outputs:
- Renderer bundle: `dist/`
- Electron main/preload bundle: `dist-electron/`
- Installers/artifacts: `release/` (per-platform)

Expected artifacts by platform:
- macOS: `.dmg` under `release/`
- Windows: `.exe` (NSIS) under `release/`
- Linux: `.AppImage` under `release/`

## Lint

```bash
npm run lint
```

## Environment variables

- `VITE_*` variables are exposed to the renderer.
- Set `VITE_API_URL` to your backend (default is `http://localhost:4000`).
- Set `VITE_SIGNALING_URL` for peer discovery (default is `ws://localhost:4444`).

Create:

```
src/prototypes/peer-client/.env
```

Example:

```ini
VITE_API_URL=http://localhost:4000
VITE_SIGNALING_URL=ws://localhost:4444
```
- `process.env` variables in Electron main/preload are available at build time/runtime according to Electron.

## Troubleshooting

- If the app doesn’t launch in dev, ensure only one Vite dev server instance is running and that Electron is allowed by your OS.
- If packaging fails, delete `dist/`, `dist-electron/`, and try again:
  ```bash
  rm -rf dist dist-electron && npm run build
  ```
- On macOS Gatekeeper warnings, right-click the app and choose Open (or disable quarantine for local testing).
