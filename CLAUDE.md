# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Working Agreements

**Never run `git add`, `git commit`, or `git push` in this repository.** Leave all changes in the working tree — the repo owner stages and commits everything personally. Read-only git commands (`status`, `log`, `diff`, `show`) are fine.

## Project Overview

Inkspired is an AI-powered tattoo generation app. Users describe a tattoo and pick a style; the app generates artwork, notifies the user when it is ready, and the backend stores it in the user's gallery. Access is gated behind a Supabase-backed account with either an active subscription or remaining credits (shown to users as “drops”; the schema still says `credits`).

**This repository contains the frontend only.** The image-generation backend was moved to a separate repo (commit `8ac719e`). This repo calls it over HTTP at `VITE_BACKEND_URL`.

## Architecture

**Stack:** React 19 + TypeScript + Vite 7, Tailwind CSS, framer-motion, react-router v8, Supabase (auth, Postgres, storage, edge functions), Stripe (embedded checkout).

**Routing** — `src/main.tsx` mounts `BrowserRouter` → `AuthProvider` → `.app-shell` (`Background` + `GalleryProvider` → `GenerationProvider` → routes), followed by `SiteFooter` on every page. Routes:

| Path | Component |
|---|---|
| `/` | `src/PromptPage.tsx` |
| `/login` | `src/pages/Login.tsx` |
| `/signup` | `src/pages/SignUp.tsx` |
| `/gallery` | `src/pages/Gallery.tsx` |
| `/profile` | `src/pages/MyProfile.tsx` |
| `/forgot-password` | `src/pages/ForgotPassword.tsx` |
| `/reset-password` | `src/pages/ResetPassword.tsx` |
| `/privacy`, `/terms`, `/contact` | `src/pages/Legal.tsx` (`PrivacyPolicy`, `TermsOfService`, `Contact`) |
| anything else | `NotFound` in `src/pages/Legal.tsx` |

**Auth** — `src/AuthContext.tsx` creates the single app-wide Supabase client and exposes `{ claims, supabase }` via the `useAuth()` hook. Always get the client from `useAuth()`; do not call `createClient` again elsewhere. The provider also handles two redirects: `SIGNED_IN` while on `/login` → `/`, and `PASSWORD_RECOVERY` → `/reset-password`. Note this file's comments are in Danish.

**App-wide state** (both reset when the signed-in account changes)
- `src/GenerationContext.tsx` — prompt draft, selected style, generation phase, completion notice and errors; survives client-side navigation, not reloads. Renders the bottom-right (top on phones) “Generation complete” / “Generation failed” notice.
- `src/GalleryContext.tsx` — cached gallery rows and signed URLs for the app session (see Supabase below).

**Components** (`src/components/`)
- `Background` — one persistent, muted, looping ink video (`public/ink.mp4`, poster `public/still.jpg`) mounted once in `main.tsx`; placement and opacity vary per route; paused when hidden or with reduced motion; it fills `.app-shell` (the page content, not the footer), so footer height never moves it. On desktop the stroke hangs into the footer's top padding by `--ink-overhang` (set in `Background.css`) and is the divider between page and footer; the background box extends by the same amount and each video `bottom` adds it back, so change the variable together with any change to the video's bottom offset or size. `filter: brightness(1.07)` turns the video's grey paper white so it disappears under `multiply`
- `Sidebar` — desktop rail (82/214 px) and phone bottom bar from 720 px down, top bar with wordmark, account menu (`<nav aria-label="Account">`)
- `Wordmark`, `Tagline` (17 rotating homepage headlines), `icons/` (`InkDrop`, `TattooMachine`)
- `PromptInput` — composer, 500-character limit, Enter to send, example fill and inline generation progress; `StyleDropdown` exports the `TattooStyle` union (`'Traditional' | 'Neo-Traditional' | 'Blackwork'`)
- `CreditsContainer` — drops / Premium indicator, signed-in homepage only
- `GeneratedTattooDisplay` — dialog for a generation error (with retry) or a just-generated design opened from the notice
- `LoginModal` — sign-in options (Google, Facebook OAuth; email links to `/login` and `/signup`)
- `useBilling` — shared plans dialog (`PricingModal`, with `src/PlanCheckoutModal.tsx` for Stripe embedded checkout) and the billing-portal redirect (`SubscriptionRedirectModal`)
- `AuthLayout` — frame, `AuthField` (labelled input with password toggle) and `AuthError` for the four auth routes; `AuthField` is reused on the profile page

**Helpers** — `src/hooks/useSignedUrls.ts` (gallery signed URLs), `src/lib/modal.ts` (`openModal`: opens a native modal `<dialog>` and returns focus to the opener on close; use it for every dialog).

**Styling** — Tailwind 3 is configured, but migrated components use plain CSS files next to the component (`Sidebar.css`, `Gallery.css`, …) built on the tokens in `src/styles/tokens.css` (colours, fonts, control height, radii, shadow) and the local fonts in `src/styles/fonts.css` (DM Sans for UI, Cormorant Garamond for headings, UnifrakturMaguntia with a Manufacturing Consent “k” for the wordmark). Keep the black-and-white palette, 44 px controls, `#992c28` for errors and danger, visible keyboard focus and `prefers-reduced-motion` handling. The design reference (“Flow”) lives outside this repo.

## Generation Flow

`generate()` in `src/GenerationContext.tsx` is the core path, and the access checks run **before** the network call:

1. `supabase.auth.getUser()` — no user → `PromptPage` opens `LoginModal`, stop
2. Read `has_access` and `credits` from the `profiles` table (keyed on `user_id`, with `Cache-Control: no-cache`)
3. `has_access !== true && credits <= 0` → `PromptPage` opens the plans dialog, stop
4. `POST {VITE_BACKEND_URL}/generate-tattoo` with `Authorization: Bearer <session.access_token>` and body `{ prompt, style }`
5. Response `{ success: true, imageBase64 }` → show the completion notice, clear the prompt, and bump `revision`, which makes the mounted page re-read `profiles` (balance) or the gallery

The draft and style are kept through blocked or failed attempts and cleared only after success. The backend decrements credits (and refunds on failure) and saves the image to the gallery; the frontend never writes credits. Keep the post-generation re-read if you touch this flow.

## Supabase

**Tables:** `profiles` (`user_id`, `has_access`, `credits`), `generated_images` (`id`, `user_id`, `storage_path`, `prompt`, `style`, `created_at`, `delete_at`, default one month after creation) and `subscriptions` (Stripe customer and subscription state, written by `stripe-webhook`).
**Storage bucket:** `tattoo-images` is **private**. The gallery only uses signed URLs (`createSignedUrls`, 24-hour lifetime), never `getPublicUrl`. `GalleryContext` caches rows and URLs per account for the app session, so returning to the gallery reuses the same URLs (and the browser's cached images); `useSignedUrls` re-signs only missing URLs or ones older than 23 hours, and only while the gallery page is open.

**Edge functions.** Only `cleanup-old-images` lives in this repo (`supabase/functions/`); it uses the service-role key to delete `generated_images` rows past their `delete_at` plus the matching storage objects. The others are deployed from elsewhere: `create-checkout-session` (`PlanCheckoutModal`), `create-portal-session` (`useBilling`), `delete-account` (`MyProfile`), `stripe-webhook` (called by Stripe) and `cleanup-user-storage`. If one of those seems missing, it is not in this repo. The Supabase project is shared by development and production.

## Development Commands

```bash
npm run dev       # Vite dev server on port 3000
npm run build     # tsc -b && vite build
npm run test      # vitest (watch mode; use `npx vitest run` for a single pass)
npm run lint      # eslint
```

To type-check without writing to `dist/`: `npx tsc --noEmit -p tsconfig.app.json`.

**Known baseline lint output** (pre-existing, not introduced by new work): an unused `req` parameter in `supabase/functions/cleanup-old-images/index.ts` and a `react-hooks/exhaustive-deps` warning in `AuthContext.tsx`.

## Configuration

**Environment variables** — copy `.env.example` to `.env`. Every var is `VITE_`-prefixed and therefore **inlined into the client bundle and visible to anyone who loads the site**. Never put a secret key here; secrets belong in Supabase edge function secrets, as `SUPABASE_SERVICE_ROLE_KEY` is in `cleanup-old-images`.

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_BACKEND_URL=
VITE_STRIPE_PUBLISHABLE_KEY=
```

**Deployment** — Netlify (`netlify.toml`): builds with `npm run build`, publishes `dist`, and rewrites every route to `index.html` (single-page-app fallback). `SECRETS_SCAN_OMIT_KEYS` lists the publishable vars so the secret scanner does not fail the build on them; add a var there only if it is genuinely safe to ship to the browser.

**TypeScript** — `@/*` maps to `src/*` (`tsconfig.app.json`, resolved at runtime by `vite-tsconfig-paths`). `strict`, `noUnusedLocals` and `noUnusedParameters` are all on.

**Testing** — vitest with jsdom and globals enabled; setup file is `src/tests/setup.ts`. Tests live in `src/tests/components/` and mock `@/AuthContext` (and Stripe where needed); jsdom has no `HTMLDialogElement.showModal`, so dialog tests stub it.

**Supabase CLI** — the `supabase` package is a dev dependency for CLI use (`npx supabase …`), not imported by the app.

## Privacy policy and terms

`SiteFooter` (`src/components/SiteFooter.tsx`) is the one place that links to them site-wide (under "About", with `/contact`), along with the studio pages and `operator.supportEmail`. Email addresses live in `operator.ts`: `contactEmail` (general, contact page), `supportEmail` (accounts, drops, billing), `email` (privacy requests).

`/privacy` and `/terms` are in `src/pages/Legal.tsx`, with their facts in `src/legal/operator.ts`. Before adding analytics, a new service that receives user data, new kinds of personal data or anything else listed in `docs/privacy-policy-maintenance.md`, update the pages as that file describes.

## Housekeeping Notes

- `README.md` is still the stock Vite template and does not describe this project.
- The production bundle is one ~640 kB chunk (Vite warns above 500 kB); route-level code splitting would remove the warning.
