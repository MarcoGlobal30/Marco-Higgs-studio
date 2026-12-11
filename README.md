# AI Studio

Your own AI image and video studio: customers buy credits and generate, the
owner account generates without credits and has an admin panel.

Brand name is a placeholder ("Bluehour"). Change it in `lib/config.ts`.

## Status

- **Built and type-checked:** accounts, sessions, credit ledger with refunds,
  generation pipeline (six tools), image upload, Stripe credit packs and
  webhook, owner mode, admin API, demo mode, design tokens, nav and footer.
- **Screens built:** landing, studio, gallery, pricing, login/signup,
  account, admin, legal drafts. Known gaps are in `docs/HANDOFF.md`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No keys needed: it starts in demo mode with a local JSON database in `.data/`
and placeholder art instead of real model output. Locally, the first account
you create is the owner.

## Go live

Copy `.env.example` to `.env.local` (or set the same variables on your host).

| Variable | What it turns on |
| --- | --- |
| `AUTH_SECRET`, `MONGODB_URI`, `OWNER_KEY` | Required in production |
| `FAL_KEY` | Real image and video generation (pay per use) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Selling credit packs |
| `RESEND_API_KEY`, `MAIL_FROM` | Password reset and confirm-your-email messages |

## Where things are

| File | What to change there |
| --- | --- |
| `lib/config.ts` | Brand name, credit packs, prices, sign-up bonus |
| `lib/catalog.ts` | Tools, models, credit price of each generation |
| `lib/catalog.server.ts` | Provider endpoint IDs and request mapping |
| `lib/providers.ts` | The model provider (fal.ai today, pluggable) |
| `lib/policy.ts` | Prompt rules checked before any money is spent |
| `app/api/**` | All server routes |
| `app/globals.css` | Design tokens and component styles |

## Pricing rule

One credit covers about $0.01 of provider cost. Packs in `lib/config.ts` sell
credits for $0.017 to $0.025 each. The gap is your margin, and it is what pays
for the owner account's own usage.

## Before you sell to the public

- Connect email (a resend.com key and a verified sender domain) so password
  reset works and free credits wait for a confirmed address.
- Have a lawyer review the terms, privacy and acceptable-use pages.
- Copy finished outputs to your own storage (provider links may not last).
- Check model endpoint IDs in `lib/catalog.server.ts`; providers rename models.
