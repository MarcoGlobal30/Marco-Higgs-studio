# Launch plan

Written 2026-12-13. Status: **waiting for owner approval. Nothing below has started.**

This is the path from the current state to a public site that takes real payments.
Each task names who does it and how we know it is finished.
"Owner" tasks are ones Claude cannot do: sign-ins, secret keys, decisions and legal review.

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

## Phase 5: Hosting

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 5.1 | Pick the host and the domain. Recommendation: Vercel | Owner | Both chosen |
| 5.2 | Approve merging `screens` into `main` | Owner | Explicit yes |
| 5.3 | Merge and push `main` | Claude | `main` contains the studio |
| 5.4 | Create the host project and set environment values (test keys first) | Claude, Owner for sign-in | Site loads on the host's address |
| 5.5 | Add the host's address to Atlas network access | Claude | Hosted site can sign a user up |
| 5.6 | Point the domain at the host | Owner, Claude guides | Site loads on the domain over https |

## Phase 6: Stripe live mode

| # | Task | Who | Finished when |
|---|------|-----|---------------|
| 6.1 | Decide: separate Stripe account for the studio, or stay on the shared one | Owner | Decision given |
| 6.2 | If shared: confirm the MedSpaBookings webhook ignores payments it does not recognise | Owner or that product's developer | Confirmed |
| 6.3 | Copy the live secret key from the Stripe dashboard into the host's settings | Owner | Key set on the host |
| 6.4 | Create the live webhook for the public address, checkout events only | Claude | Endpoint listed in Stripe; MedSpa endpoint unchanged |
| 6.5 | Put the live webhook signing secret into the host's settings | Owner, Claude guides | Secret set |
| 6.6 | Buy the smallest pack with a real card, then refund it | Owner pays, Claude verifies | Credits arrive; refund shows in Stripe |

Risk: on the shared account every studio purchase is also sent to the MedSpaBookings webhook. Task 6.1 or 6.2 must be settled before 6.6.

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
- Phases 5 and 6 wait on the host and domain choice.
- Phase 7 waits on everything before it.

## Decisions needed from the owner

1. Approve this plan.
2. Product name, company name, support email.
3. Host and domain.
4. Separate or shared Stripe account.
5. Merge `screens` into `main`.
