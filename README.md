# ClickDrop Downloader

Full-stack social media video downloader application featuring a NestJS API backend and a React + Vite frontend packaged with Capacitor for Android.

## Repository Structure

```text
.
├── backend/      # NestJS API (Prisma, yt-dlp, optional S3-compatible storage)
├── frontend/     # React 19 + Vite + Capacitor Android client
└── render.yaml   # Render deployment configuration for clickdrop-api
```

## Tech Stack

- **Backend:** NestJS 11, TypeScript, Prisma, AWS S3 SDK, `yt-dlp`
- **Frontend:** React 19, Vite, TypeScript, Capacitor 8 (Android), Lucide Icons
- **Deployment:** Render (`render.yaml`)

## Getting Started

### Backend

```bash
cd backend
pnpm install
pnpm prisma:generate
pnpm dev
```

Requires `DATABASE_URL` and Python `yt-dlp` (`backend/requirements.txt`) for media extraction.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

To build for production:

```bash
npm run build
```
