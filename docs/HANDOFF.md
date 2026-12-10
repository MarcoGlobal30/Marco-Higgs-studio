# Handoff

Last updated: 12 Nov 2026

## Built (compiles, production build passes)

| Area | Files |
| --- | --- |
| Settings: brand, packs, prices | `lib/config.ts` |
| Tools and models (browser-safe) | `lib/catalog.ts` |
| Provider endpoints and request mapping | `lib/catalog.server.ts` |
| Database: MongoDB, with local JSON fallback | `lib/store/*` |
| Login sessions, password hashing, owner check | `lib/auth.ts` |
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

## Not built: the screens

The landing page `/` is built (`app/page.tsx`, `components/landing/`). Build
the rest as static pages with
client components (see the rules in `CLAUDE.md`):

1. **Landing `/`** (built): headline from `brand.headline` in the `.display` style, a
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
   The landing page links here with `tool`, `prompt` and sometimes `aspect`
   in the URL (snap them through `normalize()`). A prompt too long for a URL
   arrives as `draft=1` instead: read it from `sessionStorage` under
   `DRAFT_KEY` (`lib/client.ts`), then remove it.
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
- Use the `unslop` skill (`.claude/skills/unslop`, CC BY 4.0, by Damir
  Sokolovsky) to check each screen for the generic AI look as it is built.
  Where it disagrees with this plan, this plan wins.

## Open decisions for Marfie

- Positioning: generic studio, or aimed at e-commerce product photos and ads.
- Brand name (placeholder is "Bluehour").
- Where to host (Vercel needs the Pro plan for commercial sites).

## Known gaps

- Failed generations are refunded only when `GET /api/generations/[id]` polls
  them. If the studio is closed before a job fails, the refund waits until
  that job is polled again. Run `refresh()` for the user's queued or running
  jobs in `GET /api/generations` and `GET /api/me` so it always happens.

## Later

- Email verification and password reset.
- Copy outputs to own storage (Cloudflare R2 or S3).
- More tools: lipsync, first/last frame, video upscale, consistent characters.
- A local provider (ComfyUI on your own GPU) in `lib/providers.ts`.
