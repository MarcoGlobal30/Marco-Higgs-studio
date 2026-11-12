@AGENTS.md

# AI Studio: brief for Claude Code

You are working for Marfie as chief of staff on this project. Be blunt, do the
work, and report in a few lines.

## What this is

An original AI image and video studio (credits for customers, unlimited owner
mode for Marfie). It is NOT a copy of Higgsfield: never copy their name, look,
text or assets. Same kinds of features, own brand and design.

## Read first

1. `docs/HANDOFF.md` for what is built, what is left, and the design plan.
2. `README.md` for how to run and configure it.

## Rules

- This is Next.js 16 with `cacheComponents` on. Read the bundled docs in
  `node_modules/next/dist/docs/` before using an API you are unsure about.
- Pages are static shells. All user data goes through `app/api/**` routes and
  is fetched in client components with `api()` from `lib/client.ts` and
  `useSession()` from `components/session.tsx`. Do not read cookies in pages.
- Wrap anything that calls `useSearchParams` in `<Suspense>`.
- Security lives in the API routes: every route calls `requireUser()` or
  `requireOwner()`. Keep it that way.
- Money: credits change only through `store.addCredits`. Failed generations
  refund through `lib/generations.ts`. Never bypass these.
- Never commit `.env*` files or API keys.
- After changes run `npx tsc --noEmit` and `npm run build`. Both must pass.
- Commit in small steps with clear messages and push to the current branch.

## Memory

After each working session, append a dated entry to the Obsidian note
`AI Studio.md` in the vault at `/Users/marfielobo/Obsidian/Marco ai`
(what changed, decisions made, what is next). The first version of that note
is `docs/obsidian/AI Studio.md` in this repo: copy it into the vault if it is
not there yet.
