# Launch plan

Written 2026-12-13. Phases 1 and 2 approved by the owner the same day.

## Progress

- **Phase 2, Stripe test mode: done 2026-12-13.** All of 2.1 to 2.6 passed on a throwaway local data folder: checkout created for each pack at $10, $25 and $50; a test buyer went from 10 to 410, 1,610 and 4,610 credits; a replayed event added nothing; forged and unsigned webhook calls were rejected. Payments were completed with Stripe's test trigger, not by typing a card into the checkout page. Repeat one purchase after phase 1.
- **Phase 1, database: done 2026-12-18.** Atlas project "AI Studio" (organization Marco Global LLC), free cluster `studio` on AWS US East, user `studio-app` with read/write on the `studio` database only, network access for the owner's Mac only. `.env.local` holds the connection. Passed against Atlas: sign-up, duplicate sign-up refused, login, wrong password refused, a demo generation (1 credit charged, shows in gallery), a test purchase (+400 credits), replay adds nothing. Test records were deleted afterwards. The older Atlas organization holding "Project 0" is still delinquent and was not touched.
- Hosting and domain (phase 5) are deferred to the end at the owner's request. The Vercel recommendation below is not approved.

## Where things stand

- Frontend and backend are built and pushed on the `screens` branch. `main` does not have them yet.
- The app runs in demo mode: local file store, fake generations, emails printed to the terminal.
- No `.env.local` exists. No database, payment, generation or email service is connected.
- Stripe account Marco Global LLC is approved for live charges and payouts.
- The Stripe account is shared with MedSpaBookings OS, which has its own live webhook.

## Rules for secret keys

- Keys go only into `.env.local` on this Mac or into the host's settings.
- Keys are never pasted into chat, printed in output or committed to git.

## Phase 1: Database

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 1.1 | Run `! brew install mongodb-atlas-cli` | Owner | `atlas --version` prints a version |
| 1.2 | Run `! atlas auth login` and approve in the browser | Owner | `atlas auth whoami` shows the account |
| 1.3 | Create Atlas project "AI Studio" | Claude | Project appears in the Atlas project list |
| 1.4 | Create a free-tier cluster in it | Claude | Cluster state is idle |
| 1.5 | Create a database user for the app with read/write on the `studio` database only | Claude | User listed in the project |
| 1.6 | Allow network access for this Mac's address | Claude | Connection from this Mac succeeds |
| 1.7 | Write `MONGODB_URI`, `MONGODB_DB=studio` and `AUTH_SECRET` to `.env.local` | Claude | App starts and reports the Mongo store |
| 1.8 | Test sign-up, login, credits, a demo generation and the gallery against Atlas | Claude | All pass; records visible in Atlas |

Open point: the host in phase 5 will need its own network access entry in Atlas.

## Phase 2: Stripe test mode

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 2.1 | Run `! stripe login` and approve in the browser | Owner | Stripe command-line key no longer expired |
| 2.2 | Write the test secret key to `.env.local` | Claude | Checkout route stops returning "not configured" |
| 2.3 | Start local webhook forwarding and write its signing secret to `.env.local` | Claude | Forwarder shows "Ready" |
| 2.4 | Buy each credit pack with a Stripe test card | Claude | Credits arrive once per purchase |
| 2.5 | Replay the same webhook event | Claude | Credits are not added twice |
| 2.6 | Send a webhook with a wrong signature | Claude | Request is rejected |

## Phase 3: Real generation and email

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 3.1 | Create a fal.ai key and put it in `.env.local` | Owner | Key present |
| 3.2 | Create a Resend account, verify a sending domain, put the key and `MAIL_FROM` in `.env.local` | Owner | Domain shows verified in Resend |
| 3.3 | Run one real image and one real video generation | Claude | Results show in the gallery; credits charged once |
| 3.4 | Force a failed generation | Claude | Credits are refunded |
| 3.5 | Send real confirm, reset and change-email messages | Claude | All three arrive and their links work |

Cost: step 3.3 spends a small amount of fal.ai credit.

## Phase 4: Brand and content

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 4.1 | Decide the final product name ("Bluehour" is a placeholder) | Owner | Name given |
| 4.2 | Give the company name and support email for the footer | Owner | Both given |
| 4.3 | Apply the name, company and email across the site and emails | Claude | No placeholder text left in `lib/config.ts` |
| 4.4 | Replace the landing sample frames with real outputs from 3.3 | Claude | Landing shows real images |
| 4.5 | Check every page in a browser at desktop and phone width | Claude | No broken layout; issues fixed |

## Phase 5: Hosting and domain

### Recommendation

- **Host: Vercel, Pro plan.** It is built by the makers of Next.js, so this app deploys without changes. Every push to `main` goes live automatically, and every other branch gets its own preview address. The free plan forbids commercial use, so a site that sells credits needs Pro, about $20 a month. Check the current price on vercel.com before paying.
- **Address, step 1: `studio.marcoglobals.com`.** You already own `marcoglobals.com`, so this costs nothing and works the same day. It lets phases 5 to 7 finish before the product name is decided.
- **Address, step 2: the brand domain.** Once the name is final (task 4.1), buy the matching `.com` (about $10 to $15 a year) and add it in Vercel. The subdomain then redirects to it. Two values change at that point: the site address setting on the host and the Stripe live webhook address.
- **Database region:** create the Atlas cluster (task 1.4) in the same region as the Vercel functions, US East by default, so pages do not wait on a distant database.

### Why not the alternatives

- **Netlify, Render, Railway:** all work, but each needs extra setup for Next.js 16 features that Vercel supports from day one.
- **Own server (DigitalOcean and similar):** cheapest per month, but you carry updates, https certificates and restarts yourself.

### Tasks

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 5.1 | Approve merging `screens` into `main` | Owner | Explicit yes |
| 5.2 | Merge and push `main` | Claude | `main` contains the studio |
| 5.3 | Create a Vercel account or team for Marco Global LLC and start the Pro plan | Owner | Team exists, billing active |
| 5.4 | Connect the GitHub repository `MarcoGlobal30/Marco-Higgs-studio` to Vercel | Owner approves the GitHub prompt, Claude guides | Project appears in Vercel |
| 5.5 | Run `! npx vercel login` so Claude can manage the project from this Mac | Owner | `vercel whoami` shows the account |
| 5.6 | Set environment values on Vercel: database, auth secret, Stripe test keys, fal.ai, Resend, site address | Claude; Owner pastes any key Claude does not hold | All values listed in Vercel |
| 5.7 | First deploy on the Vercel address | Claude | Site loads; sign-up works |
| 5.8 | Allow the hosted site in Atlas network access | Claude | Hosted sign-up writes to Atlas |
| 5.9 | Check generation on the host, including a video, against Vercel's time limit per request | Claude | Video finishes, or the limit is raised or the route adjusted |
| 5.10 | Add `studio.marcoglobals.com` in Vercel | Claude | Vercel shows the DNS record to create |
| 5.11 | Create that DNS record (one CNAME) at the company where `marcoglobals.com` is registered | Owner, Claude gives the exact values | Site loads on the subdomain over https |
| 5.12 | Create a Stripe test webhook for the hosted address and run a test purchase there | Claude | Credits arrive on the hosted site |
| 5.13 | Verify the Resend sending domain so emails come from the same domain as the site | Owner adds DNS records, Claude gives the values | Resend shows verified |
| 5.14 | Later: buy the brand domain, add it in Vercel, redirect the subdomain, update site address and Stripe webhook | Owner buys, Claude does the rest | Site loads on the brand domain |

Open point for 5.8: Vercel functions do not have a fixed address. The simple setting is to let Atlas accept connections from anywhere and rely on the database password. The stricter setting is Vercel's fixed-address add-on, which costs extra. Recommendation: start with the simple setting and a long random password.

## Phase 6: Stripe live mode

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 6.1 | Decided 2026-12-13: the studio stays on the shared Marco Global LLC account | Owner | Done |
| 6.2 | Confirm the MedSpaBookings webhook ignores payments it does not recognise. If its code is on this Mac, Claude reads it and reports | Owner points to the code, Claude checks | Confirmed, or a fix agreed |
| 6.3 | Copy the live secret key from the Stripe dashboard into the host's settings | Owner | Key set on the host |
| 6.4 | Create the live webhook for the public address, checkout events only | Claude | Endpoint listed in Stripe; MedSpa endpoint unchanged |
| 6.5 | Put the live webhook signing secret into the host's settings | Owner, Claude guides | Secret set |
| 6.6 | Buy the smallest pack with a real card, then refund it | Owner pays, Claude verifies | Credits arrive; refund shows in Stripe |

Risk: on the shared account every studio purchase is also sent to the MedSpaBookings webhook. Task 6.2 must be settled before 6.6.

## Phase 7: Before public launch

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 7.1 | Lawyer review of the terms, privacy and refund pages | Owner | Review done; changes applied |
| 7.2 | Full run on the live site: sign-up, confirm email, purchase, generation, password reset, change email | Claude | All pass |
| 7.3 | Set the owner account and check the admin page | Claude | Admin checklist shows every item ready |
| 7.4 | Update `docs/HANDOFF.md` and `README.md` to the live setup | Claude | Docs match reality |

## Order and blockers

- Phases 1 and 2 can run today. They need three owner commands: 1.1, 1.2 and 2.1.
- Phase 3 waits on two owner keys.
- Phase 4 waits on the name.
- Phase 5 waits on approval of the hosting recommendation and the merge. It does not wait on the product name.
- Phase 6 waits on phase 5 and on task 6.2.
- Phase 7 waits on everything before it.

## Decisions needed from the owner

1. Approve this plan, including Vercel Pro and `studio.marcoglobals.com` as the first address.
2. Merge `screens` into `main`.
3. Product name, company name, support email. These can come after hosting.

Already decided: the studio uses the shared Stripe account.
