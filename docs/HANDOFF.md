# Handoff

Last updated: 12 Dec 2026

## Built (compiles, production build passes)

| Area | Files |
| --- | --- |
| Settings: brand, packs, prices | `lib/config.ts` |
| Tools and models (browser-safe) | `lib/catalog.ts` |
| Provider endpoints and request mapping | `lib/catalog.server.ts` |
| Database: MongoDB, with local JSON fallback | `lib/store/*` |
| Login sessions, password hashing, owner check, emailed-link tokens | `lib/auth.ts` |
| Email (Resend, or printed in the terminal locally) | `lib/mail.ts` |
| Confirm-email, reset and sign-up bonus steps | `lib/account.ts` |
| Route wrapper, rate limit, site URL | `lib/http.ts` |
| Provider layer: fal.ai and demo mode | `lib/providers.ts` |
| Status polling, refunds, public shape | `lib/generations.ts` |
| Prompt policy | `lib/policy.ts` |
| Placeholder art for demo mode | `lib/demo-art.ts` |
| Browser helpers | `lib/client.ts`, `components/session.tsx` |
| Nav, footer, layout, design tokens | `components/*`, `app/layout.tsx`, `app/globals.css` |

API routes (all under `app/api/`):

| Route | Does |
| --- | --- |
| `POST auth/signup`, `auth/login`, `auth/logout` | Accounts |
| `POST auth/forgot`, `auth/reset` | Password reset by emailed link |
| `POST auth/verify`, `auth/verify/send` | Confirm an email address, re-send the link |
| `POST account/password` | Change password (needs the current one) |
| `POST account/email`, `account/email/confirm` | Change email: link to the new address, then confirm |
| `GET me` | Current user, demo flag, payments flag |
| `POST owner/claim` | Turns the logged-in account into the owner with `OWNER_KEY` |
| `POST upload` | Uploads a start image, returns its URL |
| `POST generate` | Charges credits, submits the job |
| `GET generations`, `GET/DELETE generations/[id]` | List, poll status, delete |
| `POST checkout`, `POST stripe/webhook` | Buy credit packs |
| `GET admin/overview`, `POST admin/grant` | Owner panel data, grant credits |
| `GET demo-art` | Placeholder SVG art |

Tools wired: text to image, text to video, image to video, edit image,
upscale, remove background. Camera-move presets for the video tools.

## Screens (built 18 Nov 2026, branch `screens`)

All eight below are built, type-check, build, and were checked at 390 px
phone width in demo mode. Shared pieces: `components/Gate.tsx` (login and
owner gate), `components/Media.tsx` (image/video/demo output),
`components/PacksTable.tsx`. Touch targets are 44 px on coarse pointers
(`globals.css`).

Known gaps:

- Legal pages are drafts with [bracketed] decisions for a lawyer. The
  privacy draft does not yet name the email provider (Resend).
- The new `/forgot`, `/reset`, `/verify` pages were tested through the API
  and render, but were not eyeballed at phone width.
- The account page's new Password and Email forms were tested through the
  API and render, but were not eyeballed at phone width.

## Email, password reset, confirmed addresses (built 12 Dec 2026)

- Pages `/forgot`, `/reset`, `/verify` in `components/Recover.tsx`; "Forgot
  your password?" on the login form; a confirm-email notice on `/account`
  (and in the studio when free credits are waiting on it).
- Links are signed tokens, nothing stored. A reset link lasts 1 hour and
  dies when the password changes; a confirm link lasts 3 days. Neither works
  as a login. A reset signs out every other device (`passwordChangedAt`).
- Email modes (`mailMode()` in `lib/mail.ts`): `resend` with
  `RESEND_API_KEY` + `MAIL_FROM`; `log` locally without them (mail printed in
  the terminal, link shown on the page); `off` in production without them
  (reset returns a clear "not set up" message).
- Sign-up bonus: with real email on, the free credits are held until the
  address is confirmed. It is applied once per account (`uniqueRef`).
- Account page (`components/AccountSecurity.tsx`): change password (signs
  out other devices) and change email. The address only changes when the
  link sent to the new address is opened; the old address gets a notice.
  Password changes and resets also send a notice.
- Also fixed: gallery image/video filter now runs on the server
  (`GET /api/generations?kind=`); admin totals reload after a grant; admin
  checklist has an Email row and marks unconfirmed accounts.

Original brief for each screen:

1. **Landing `/`**: headline from `brand.headline` in the `.display` style, a
   prompt box that sends people to `/studio?tool=...&prompt=...` (or to
   `/signup?next=...` when logged out), a strip of sample frames, a table of
   tools built from `tools` in `lib/catalog.ts` with "from N credits"
   (`priceFrom`), the credit packs, a short FAQ.
2. **Studio `/studio`**: left, a form (tool, model, image upload, prompt,
   camera move, aspect, duration, resolution, count, Generate button showing
   the credit cost). Right, a dark `.monitor` showing the selected result,
   with a row of recent takes under it. Poll `GET /api/generations/[id]`
   every 2.5 s while a job is queued or running. Show a red `.tally` dot
   while generating. On an image result offer: animate, upscale, edit, remove
   background (these switch tool and reuse the output as the input image).
3. **Gallery `/gallery`**: grid of finished generations, filter by image or
   video, load more (`before` cursor), open one large, download, delete.
4. **Pricing `/pricing`**: packs from `billing.packs`, what a credit buys,
   Buy button calling `POST /api/checkout` and redirecting to the returned URL.
5. **Account `/account`**: balance, owner-key form, log out.
6. **Admin `/admin`** (owner only): setup checklist from
   `GET /api/admin/overview`, totals, user table with a grant-credits control.
7. **Login `/login`, sign up `/signup`**: honour a `next` query parameter.
8. **Legal**: `/legal/terms`, `/legal/privacy`, `/legal/acceptable-use` as
   clearly marked drafts for a lawyer to review.

## Design plan (keep it original)

- Page is a neutral studio grey so generated images carry the colour.
  Tokens are in `app/globals.css`: cyc, paper, ink, chroma (blue, actions
  only), tally (red, "in progress" only), slate (the one dark surface).
- One typeface, Archivo Variable: `.display` is the condensed heavy cut for
  headlines, `.wordmark` the wide cut for the logo, normal width for text.
- Left-aligned layouts. Tables for lists of tools and packs (`.sheet`), not
  rows of identical cards. Sentence-case labels. No arrows in button text.
- Must work on a phone first: 44 px touch targets, tables stack (`.sheet-stack`).

## Open decisions for Marfie

- Positioning: generic studio, or aimed at e-commerce product photos and ads.
- Brand name (placeholder is "Bluehour").
- Where to host (Vercel needs the Pro plan for commercial sites).

## Later

- Copy outputs to own storage (Cloudflare R2 or S3).
- More tools: lipsync, first/last frame, video upscale, consistent characters.
- A local provider (ComfyUI on your own GPU) in `lib/providers.ts`.
