---
project: AI Studio
status: building
started: 2026-11-12
tags: [venture, ai-studio]
---

# AI Studio

Own AI image and video studio. Customers buy credits; my owner account
generates without credits. Not a Higgsfield copy: own brand, own design.

## Decisions (12 Nov 2026)

- An exact Higgsfield clone is not possible or legal. Build the core tools
  under my own brand instead.
- "Unlimited free" does not exist: every generation costs GPU time. My own use
  becomes free only when customer margin covers the provider bill.
- No subscription for me: pay the model provider per generation.
- Stack: Next.js 16, MongoDB, Stripe, fal.ai model API.
- One credit covers about $0.01 of provider cost; packs sell credits at
  $0.017 to $0.025 each.
- Placeholder brand name: Bluehour.

## Costs to remember

- Image: about $0.08 each. Video: about $0.40 for 5 seconds at 768p.
- $10 of API credit is about 25 clips or 125 images.

## Built

Accounts, credits with refunds, six tools (text to image, text to video,
image to video, edit, upscale, remove background), camera-move presets,
Stripe credit packs, owner mode, admin API, demo mode.

## Next

- [ ] Decide positioning: generic studio or e-commerce product photos and ads
- [ ] Pick the brand name
- [ ] Build the screens (see docs/HANDOFF.md in the repo)
- [ ] Create accounts: fal.ai key, MongoDB Atlas, Stripe webhook
- [ ] Deploy and claim owner access with OWNER_KEY
- [ ] Before public launch: email verification, password reset, legal review

## Log

- 2026-11-12: Backend built and handed to the repo. Screens not started.
