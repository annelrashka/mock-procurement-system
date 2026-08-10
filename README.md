# Nautica Procure

A responsive Marine Technical request and approval showcase built with Next.js. It models vessel submission, department signatures, Logistics HO review, and Site Logistics DPM preparation. Demo records and interactions are stored locally in each visitor's browser.

## Local development

Requirements: Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production build

```bash
npm run build
npm start
```

The native Next.js build creates the `.next` directory.

## Deploying to Vercel

Import the repository and use these settings:

- Framework Preset: **Next.js**
- Root Directory: **repository root**
- Build Command: **npm run build**
- Output Directory: **leave the override disabled** (Next.js default)
- Install Command: **npm install** or automatic

If the Vercel project previously used a custom output directory such as `dist`, remove that override before redeploying.

## Showcase data

All demo data is stored under the browser's local storage. Use **Reset demo data** in the sidebar to restore the original catalog and requests.
