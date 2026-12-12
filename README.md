# Web dashboard — Influencer Marketing & Rewards Platform

Next.js (App Router, TypeScript strict) web app containing:

- **Admin console** (`/admin/...`) — moderation, verification, finance, fraud, configuration.
- **Creator studio** (`/influencer/...`) — campaigns, tracking links, analytics, reports.
- **Public tracking page** (`/campaign/[code]`) — the shareable campaign link.

It talks to the backend **only** through the REST contract in [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md). All money is handled as integer **paise** and displayed as INR (`₹1,23,456.78`); all dates are displayed in **Asia/Kolkata**.

## Stack

Next.js 16 (App Router, Turbopack, Cache Components) · React 19 · Tailwind CSS 4 · Radix primitives (shadcn-style components in `src/components/ui`) · TanStack Query · react-hook-form + zod · Recharts · lucide-react · sonner · next-themes · qrcode.react · Vitest + Testing Library · Playwright.

## Requirements

- Node.js **20.9+** (developed on Node 24) and npm 10+
- A running backend (see `../backend`) reachable from the browser

## Setup

### Windows (PowerShell)

```powershell
cd "d:\influncer project\web"
Copy-Item .env.example .env.local      # then edit values
npm install
npm run dev                            # http://localhost:3000
```

### Ubuntu / macOS

```bash
cd web
cp .env.example .env.local             # then edit values
npm ci                                 # or: npm install
npm run dev                            # http://localhost:3000
```

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:4000` | Backend origin. Requests go to `{value}/api/v1/...`; the click fallback uses `{value}/c/:code`. |
| `NEXT_PUBLIC_APP_NAME` | `Influencer Rewards` | Product name in UI and titles. |
| `NEXT_PUBLIC_APP_DOWNLOAD_URL` | _(empty)_ | Mobile-app download link for "Get the app" buttons (hidden when empty). |
| `E2E_BASE_URL` | _(unset)_ | Playwright: test a running deployment instead of starting `next dev`. |

`NEXT_PUBLIC_*` values are inlined at **build time** — rebuild after changing them.

**Backend requirements:** CORS must allow the web origin with the `Authorization`, `Content-Type` and `Idempotency-Key` headers. The backend's `PUBLIC_LINK_BASE` should point at this app so `CampaignLink.url` resolves to `https://<web-host>/campaign/<code>`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on :3000 |
| `npm run build` / `npm start` | Production build / serve (port via `PORT` or `-p`) |
| `npm run lint` | ESLint (next core-web-vitals + TypeScript) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit + component tests |
| `npm run e2e:install` then `npm run e2e` | Playwright smoke tests (starts `next dev` on :3100 unless `E2E_BASE_URL` is set) |

## Authentication & token storage (design decision)

- `POST /auth/login` (email + password). Users are routed by role: `ADMIN → /admin`, `INFLUENCER → /influencer`; `USER` accounts are signed out immediately and shown "Users use the mobile app".
- **Tokens live in memory and are mirrored to `localStorage`** (`ip.auth.v1`) so reloads keep the session; a `storage` listener keeps tabs in sync (logout in one tab logs out all).
- `src/lib/api.ts` attaches `Authorization: Bearer`, and on `401` with `error.code = "TOKEN_EXPIRED"` performs a **single-flight** `POST /auth/refresh` (concurrent requests share one refresh), stores the rotated pair and retries once. If refresh fails the session is cleared and the user is sent to `/login`.
- A **non-sensitive `ip_role` cookie** (role only, no token) is written after login. `src/proxy.ts` (Next 16's replacement for `middleware.ts`) uses it to redirect obvious wrong-area navigations before rendering. It is a routing hint only — the client `RoleGuard` re-validates with `/auth/me`, and the API enforces authorisation on every call.
- Trade-off: `localStorage` tokens are readable by injected scripts, so the app renders no untrusted HTML, uses React escaping everywhere, and sets `X-Frame-Options`, `nosniff` and a strict referrer policy. If you need httpOnly cookies, add a Next route handler that proxies `/auth/*` and stores the refresh token in an httpOnly cookie — the API client's `TokenStore` interface is the only seam to change.
- Admin navigation items are hidden when the admin lacks the permission, and each admin page is wrapped in `RequirePermission` (super admins have all permissions).

## Pages

| Route | Description |
|---|---|
| `/login` | Email/password sign-in, role routing |
| `/campaign/[code]` | Public campaign card → "Open Instagram Reel" records a click (`POST /links/:code/click`) then redirects; falls back to `GET /c/:code` on network errors |
| `/admin` | KPI cards + clicks / signups / payouts charts (REPORTS_VIEW; otherwise a permission-aware shortcut list) |
| `/admin/users` | Search, role/status filters, pagination, detail drawer, suspend/activate, delete (anonymise) with reason |
| `/admin/influencers` | Verification queue + all influencers, Instagram profile links, approve / reject with reason |
| `/admin/campaigns`, `/admin/campaigns/[id]` | Filters; detail with stats, daily chart, devices, budget, activities, links, submissions; approve/reject, status change, budget edit |
| `/admin/verifications` | Evidence review queue with lightbox, duplicate-evidence warnings, approve (note) / reject (reason), verification history |
| `/admin/wallets`, `/admin/wallets/[userId]` | Balances; per-user ledger; manual credit/debit with reason + `Idempotency-Key` |
| `/admin/withdrawals` | Approve → mark paid with UTR, or reject with reason |
| `/admin/payments` | Payment report with IST date range, total, CSV export (all pages) |
| `/admin/analytics` | Click charts, top campaigns, devices, date presets |
| `/admin/fraud` | Fraud flags with severity badges, details JSON, status updates |
| `/admin/rewards` | Reward rule per activity type (₹ inputs → paise) |
| `/admin/notifications` | Broadcast form with preview + confirmation |
| `/admin/audit-logs` | Filterable audit log with before/after field diff |
| `/admin/admins` | Create admins, edit permission checkboxes / super-admin / status |
| `/admin/settings` | System config key/value JSON editor with validation |
| `/influencer` | Stats, clicks chart, campaigns by status, verification banner |
| `/influencer/profile` | Account, avatar, creator profile, Instagram (re)submission, password |
| `/influencer/campaigns` | List with status tabs |
| `/influencer/campaigns/new`, `/[id]/edit` | Campaign form: image upload, reel URL validation, dates (IST), budget ₹, dynamic activities with ₹ rewards |
| `/influencer/campaigns/[id]` | Stats, budget utilisation, daily chart, devices, tracking links (generate / copy / share / QR), read-only submissions, pause / resume / cancel |
| `/influencer/reports` | Click & budget reports across campaigns with CSV export |

## Project structure

```
src/
  app/                 routes (admin, influencer, campaign/[code], login)
  components/ui/       design-system primitives (button, dialog, table, …)
  components/shared/   data table, charts, dialogs, lightbox, JSON diff, states
  components/campaign/ campaign form, stats, links (QR/share), submissions
  components/layout/   app shell, sidebar, top bar, guards
  hooks/               useApiQuery / useApiAction, list state, influencer profile
  lib/                 api client, token store, formatting, types, utils
  providers/           React Query, theme, auth
  proxy.ts             role-cookie route guard
```

## Deployment

### Vercel

1. Import the repository, set **Root Directory** to `web`.
2. Add the environment variables above (Production + Preview).
3. Deploy. The proxy runs automatically; no other configuration is needed.

### Node + PM2 + Nginx (Ubuntu)

```bash
# on the server
sudo apt-get install -y nginx
npm i -g pm2
git clone <repo> /srv/influencer && cd /srv/influencer/web
cp .env.example .env.production   # set NEXT_PUBLIC_API_BASE_URL=https://api.example.com
npm ci && npm run build
pm2 start npm --name influencer-web -- start -- -p 3000
pm2 save && pm2 startup           # restart on boot
```

`/etc/nginx/sites-available/influencer-web`:

```nginx
server {
  listen 80;
  server_name app.example.com;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }

  location /_next/static/ {
    proxy_pass http://127.0.0.1:3000;
    expires 1y;
    add_header Cache-Control "public, immutable";
  }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/influencer-web /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d app.example.com   # HTTPS (role cookie is marked Secure on https)
```

Redeploy: `git pull && npm ci && npm run build && pm2 reload influencer-web`.

## Contract assumptions

The contract leaves some response details open; the UI handles them defensively:

- **Money** fields may arrive as JSON numbers or numeric strings (BigInt serialisation); both are accepted (`toPaise`).
- `GET /admin/users/:id` → `User & { wallet, recentTransactions: WalletTxn[], submissionsCount, lastLoginAt?, deletionRequestedAt? }`.
- `GET /admin/users` items include `wallet` (`Wallet | null`); `GET /admin/wallets` items include `userId` and/or `user: { id, phone, email, profile }`.
- `GET /admin/influencers` items include `user` (`{ id, phone, email, profile }`) and `campaignsCount`.
- `GET /admin/campaigns` and `/campaigns/mine` items include `stats: CampaignStats`; `GET /admin/campaigns/:id` includes `stats` and `links`.
- Admin submissions include `user: { id, phone, email?, profile? }` and `duplicateEvidence: boolean`; `GET /submissions/:id` returns `logs: { id, fromStatus, toStatus, note, actorId, createdAt }[]`.
- Withdrawals include `user` (same summary shape); `PaymentTransaction` follows the Prisma model plus `withdrawal: { method, upiId, user }`; `meta.totalPaise` is the filtered total.
- `FraudFlag` / `AuditLog` follow the Prisma models plus optional `user` / `actor: { phone, email }`.
- `from`/`to` query params are sent as ISO-8601 UTC instants (start/end of the selected IST day). Daily series `date` values are `YYYY-MM-DD` buckets.
- `GET /influencers/me` returns `404` when an INFLUENCER-role account has no influencer profile yet; the profile page then offers `POST /influencers/register`.
- `/campaigns/mine` has no `q` param in the contract, so the influencer campaign search filters the loaded page client-side.
- `PUT /admin/reward-rules/:activityType` upserts (rules for unconfigured types can be created from the UI).
- Validation errors may carry `details` as `[{ path, message }]` or `{ field: message }`; both are mapped to form fields.
