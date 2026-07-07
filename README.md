# bookmyshow-web

A **BookMyShow-style** movie-booking frontend built with **Next.js 16** (App
Router), **React 19**, **TypeScript**, and **Tailwind CSS**. Talks to a FastAPI
backend through a server-side BFF proxy so JWTs stay in an httpOnly cookie and
never touch the browser.

## Features

- **Browse & discover** — cities, movies, and shows with search + city/date
  filters.
- **Seat map** — live availability with per-seat-type pricing; short-lived
  holds during checkout.
- **Payments** — Razorpay Checkout with automatic close on failure/dismiss;
  server-verified signature on the API side.
- **My bookings** — recent-first list with movie, theatre, screen, and start
  time inline; a detail page with the full show context and cancel action for
  live bookings.
- **Auth** — email/password via the API; JWT stored in an httpOnly cookie set
  by the BFF route.
- **BFF proxy** — a single catch-all route (`app/api/proxy/[...path]`) forwards
  requests to the API with the JWT attached, so no CORS handling is needed in
  the browser.

## Tech stack

Next.js 16 (App Router, RSC) · React 19 · TypeScript 5 · Tailwind CSS ·
Razorpay Checkout JS.

## Getting started

```bash
npm install
cp .env.example .env.local     # fill in the values below
npm run dev
```

Open http://localhost:3000.

### Environment

```
BACKEND_URL=http://localhost:8000        # FastAPI base URL (server-side only)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Project layout

```
app/                    App Router pages (server components by default)
  api/proxy/[...path]/  BFF: forwards to BACKEND_URL with the JWT cookie
  bookings/             My bookings list + detail
  shows/[id]/           Show page (seat map + checkout)
components/             UI + client components (seat-map, booking-poller, ...)
lib/
  api-server.ts         Server-side fetch helper
  api.ts                Client-side fetch helper (goes through the proxy)
  types.ts              Types mirrored from the API's Pydantic schemas
```

## Deployment

Deployed on **Vercel**. Set `BACKEND_URL` and `NEXT_PUBLIC_APP_URL` on the
project's environment variables and push to `main`.
