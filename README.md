# Bechedaw.com — Frontend (Client)

Bechedaw.com is a full-stack, role-based community buy & sell marketplace for pre-owned goods. This repository is the **Next.js 16 (App Router) + React 19 + Tailwind CSS v4** client: a public marketplace plus role-specific dashboards for Buyers, Sellers and Admins, with Google Sign-In, ImgBB-backed image uploads, Stripe Checkout payments and the Gemini-powered Bechedaw Assistant chat widget.

- **Live URL:** https://bechedawcom-client.vercel.app
- **Backend API:** https://bechedaw-backend-virid.vercel.app/api/v1
- **Server repository:** https://github.com/tanbeen-apurbo/bechedaw.com-server

---

## Purpose

Bechedaw.com gives communities a trusted, searchable marketplace instead of fragmented social-media buy/sell groups. Buyers can browse approved listings, search/filter/sort, save favourites, pay securely and review sellers; approved sellers can publish and manage listings/sales; admins moderate sellers, listings, orders, categories, reviews and transactions with analytics dashboards.

---

## Test Credentials

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | `admin@bechedaw.com` | `Admin@123` | Admin console at `/dashboard/admin` |
| Buyer (User) | `buyer@bechedaw.com` | `Buyer@123` | Buyer dashboard at `/dashboard/user` |
| Seller | `seller@bechedaw.com` | `Seller@123` | Approved seller dashboard at `/dashboard/seller` |
| Pending Seller | `pending.seller@bechedaw.com` | `Seller@123` | Sees pending status page; seller APIs blocked until approved |
| Buyer Applicant | `applicant@bechedaw.com` | `Buyer@123` | Has a pending seller application |

> These accounts are seeded for demonstration/testing. Change or remove them before using the platform commercially.

---

## Key Features

### Public & Buyer
- Landing page with hero search, featured listings, popular categories, how-it-works, testimonials and CTA sections.
- Marketplace listing browse/search with keyword, category, condition, location, price range, featured filter, sorting and pagination (all query params sent to the backend).
- Listing detail page with image gallery, seller profile, reviews, wishlist toggle and buy/checkout flow.
- Register (Buy or Sell role selection) and Login pages with validation, inline error messages and password rules.
- **Google Sign-In / Sign up:** “Continue with Google” button on Login and Register pages. It performs a full-page redirect to the backend (`/api/v1/auth/google`), completes OAuth via Better Auth/Google, and returns to `/auth/google/callback#token=...`, where the client stores the JWT, refreshes the user and redirects to the right dashboard. Google sign-up creates a buyer account.
- Session persisted in `localStorage` (`bechedaw_token`) and resolved via `GET /auth/me`; survives reloads and payment redirects.
- Buyer dashboard: overview, My Orders, Order Details (timeline, pay/retry/cancel, mark delivered, review), Wishlist, My Reviews, Become a Seller application, Profile settings, Notifications.
- Image uploads (profile photo, listing photos, seller NID/document) are sent to the backend which uploads them to ImgBB.
- In-app notifications and toast feedback for success/error operations.
- Bechedaw Assistant floating chat widget backed by the server-side AI endpoint, with loading indicators and real listing recommendations.

### Seller
- Pending-seller status screen; approved sellers access the full seller dashboard.
- Dashboard overview with stats and charts.
- My Listings (create, edit, delete), create/edit listing form with category, condition, price, location, image URLs and image file uploads (uploaded to ImgBB by the backend).
- My Sales (mark paid orders as shipped/delivered as permitted), My Purchases (seller as buyer), Reviews, Profile with business details.

### Admin
- Admin overview with aggregate analytics/charts (from MongoDB aggregation pipelines on the backend).
- Manage Users (search, view details, ban/unban, promote to seller, change role).
- Manage Sellers (filter by status, approve/reject seller applications, ban/unban).
- Manage Listings (search/filter/sort, approve/reject, feature/unfeature, remove).
- Manage Categories (full CRUD, image upload, active toggle, guarded deletion).
- Manage Orders (search/filter, details, refunds), Transactions, Reviews moderation.

### UX & Quality
- Distinct Bechedaw visual identity: custom color palette, Sora + DM Sans typography, consistent rounded cards/buttons, responsive layouts, hover/focus states.
- Skeleton loaders/spinners for data fetching, auth checks, uploads and payments; never blank screens.
- Custom 404 page and Unauthorized page; friendly API error messages.
- Role-based route guards (`AuthGuard`) for private dashboards; pending sellers can't reach seller-only listings pages.
- Custom X logo (not the old Twitter bird) in the footer; newsletter form (UI), quick links, contact information and copyright.
- Accessible UI primitives (buttons, inputs, modal, pagination, charts, etc.).

---

## Tech Stack & npm Packages

- **Next.js 16.5.1** (App Router), **React 19.3.1**, **TypeScript 5.9**
- **Tailwind CSS v4** (`@tailwindcss/postcss`)
- **lucide-react** icons
- `next/font/google` (Sora + DM Sans)
- ESLint 9 + `eslint-config-next`

### Dependencies
- `next`
- `react`
- `react-dom`
- `lucide-react`

### Dev Dependencies
- `@tailwindcss/postcss`
- `@types/node`, `@types/react`, `@types/react-dom`
- `eslint`, `eslint-config-next`
- `tailwindcss`
- `typescript`

---

## Environment Variables

Create `.env.local` from `.env.example`:

```env
# Must include the /api/v1 suffix
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1

# Public URL of this Next.js site
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Production (Vercel project `bechedaw.com-client`):

```env
NEXT_PUBLIC_API_URL=https://bechedaw-backend-virid.vercel.app/api/v1
NEXT_PUBLIC_SITE_URL=https://bechedawcom-client.vercel.app
```

> Only public configuration belongs in `NEXT_PUBLIC_*` variables. Keep MongoDB credentials, Stripe secret keys, Gemini keys, Google client secret and ImgBB API key on the backend only.

---

## Getting Started

```bash
npm install
cp .env.example .env.local   # update if backend is not on localhost:5000
npm run dev                  # http://localhost:3000
```

### Scripts
| Script | Description |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |

---

## Pages & Routes

| Route | Description |
|---|---|
| `/` | Home page |
| `/listings` | Browse listings (search, filters, sort, pagination) |
| `/listings/[id]` | Listing details + checkout |
| `/login`, `/register` | Auth pages with Google Sign-In |
| `/auth/google/callback` | Google OAuth callback: stores JWT and redirects |
| `/become-seller` | Seller application page (existing users) |
| `/about`, `/contact`, `/terms` | Static pages |
| `/payment/success`, `/payment/cancel` | Stripe return pages |
| `/dashboard` | Role-based dashboard redirect |
| `/dashboard/user` (+ `/orders`, `/orders/[id]`, `/reviews`, `/wishlist`, `/profile`) | Buyer dashboard |
| `/dashboard/seller` (+ `/listings`, `/listings/create`, `/listings/[id]/edit`, `/sales`, `/purchases`, `/reviews`, `/profile`) | Seller dashboard |
| `/dashboard/admin` (+ `/users`, `/sellers`, `/seller-applications`, `/listings`, `/categories`, `/orders`, `/transactions`, `/reviews`) | Admin dashboard |
| `/dashboard/notifications`, `/dashboard/profile`, `/dashboard/orders/[id]` | Shared dashboard routes |
| `/unauthorized` | Unauthorized access page |
| `not-found.tsx` | Custom 404 page |

Private dashboard routes require authentication and the correct role; unauthenticated users are guided to login and restored to their requested path after signing in.

### Google OAuth Flow (client)
1. User clicks **Continue with Google** (`components/auth/google-button.tsx`) — a full-page link to `${NEXT_PUBLIC_API_URL}/auth/google`.
2. Backend redirects to Google → Google redirects to backend Better Auth callback `/api/auth/callback/google`.
3. Backend exchanges the Better Auth session for a marketplace JWT and redirects to `https://<client>/auth/google/callback#token=<jwt>`.
4. `app/auth/google/callback/page.tsx` stores the token with `setToken`, removes it from the address bar, calls `refreshUser()` and redirects to the dashboard or `next` path.

### Image Uploads
All image upload forms send multipart `FormData` to the backend, which uploads images to ImgBB and stores the resulting CDN URLs:
- Profile photo (`register`, profile settings) → `profileImage`
- Listing photos (`components/dashboard/listing-form.tsx`) → `images` (URLs and/or file files, up to 5)
- Seller NID/document (`/become-seller`) → `nidOrDocument` (JPG/PNG/WebP/GIF)

---

## Deployment (Vercel)

- Vercel project: `bechedaw.com-client` — production URL `https://bechedawcom-client.vercel.app`.
- Framework preset: Next.js. Build `npm run build`; install `npm ci`.
- Set `NEXT_PUBLIC_API_URL=https://bechedaw-backend-virid.vercel.app/api/v1` and `NEXT_PUBLIC_SITE_URL=https://bechedawcom-client.vercel.app` in Vercel production settings.
- Google OAuth and ImgBB are configured on the backend; the client only calls the backend endpoints.
- All routes refresh safely (client components read auth state from storage + `/auth/me`, with Suspense fallbacks for `useSearchParams`).

---

## Notes & Known Limitations

- Google OAuth requires the backend's redirect URI (`https://bechedaw-backend-virid.vercel.app/api/auth/callback/google`) to be registered in Google Cloud Console for the configured OAuth client.
- ImgBB uploads depend on a valid, activated ImgBB API key on the backend (the configured key returned ImgBB error code `103` during testing — activate the ImgBB account or replace `IMGBB_API_KEY`).
- Stripe payment success/cancel pages depend on the backend Stripe configuration and the backend `WEB_URL` being set to this client's live URL.
- A downloadable PDF receipt/invoice is not implemented (optional assignment feature); order details show the full payment summary instead.
- Automated unit/integration test suites are not included.

---

## License

ISC — educational/assignment project.
