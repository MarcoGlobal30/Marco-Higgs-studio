// Everything a non-developer is likely to change lives in this file.

export const brand = {
  /** Placeholder name. Change it here and it updates across the whole site. */
  name: "Bluehour",
  headline: ["Describe the shot.", "Get the footage."],
  description:
    "Turn a sentence or a still into images and video. Pay per generation with credits, no subscription.",
  /** Legal entity shown in the footer and on the legal pages. */
  company: "Your Company Name",
  supportEmail: "support@example.com",
};

export const billing = {
  /** Stripe currency code. */
  currency: "usd",
  currencySymbol: "$",
  /**
   * Free credits for each new account. Once email is connected they are only
   * given after the address is confirmed; until then keep this small (or 0)
   * or people can farm sign-ups.
   */
  signupBonus: 10,
  /** Roughly what one credit costs you at the model provider. Prices in catalog.ts are built on this. */
  providerUsdPerCredit: 0.01,
  /** One-off credit packs sold through Stripe Checkout. */
  packs: [
    { id: "starter", name: "Starter", credits: 400, price: 10 },
    { id: "creator", name: "Creator", credits: 1200, price: 25 },
    { id: "studio", name: "Studio", credits: 3000, price: 50 },
  ],
};

export type Pack = (typeof billing.packs)[number];
