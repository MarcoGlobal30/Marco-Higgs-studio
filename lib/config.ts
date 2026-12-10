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
   * Free credits for each new account. There is no email verification yet,
   * so keep this small (or 0) or people can farm sign-ups.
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

export interface Sample {
  prompt: string;
  tool: "text-to-image" | "text-to-video";
  aspect: "16:9" | "9:16" | "1:1" | "4:3" | "3:4" | "21:9";
  /**
   * A real result to show, e.g. "/samples/ridges.jpg" saved in /public.
   * Leave it out and placeholder art is drawn, with a note saying so.
   */
  image?: string;
  /** Seed for the placeholder art when there is no image. Picked to avoid purple and the action blue. */
  art?: string;
}

/**
 * Example prompts on the landing page. Clicking one fills the prompt box. The
 * first one opens on the monitor, so make it a strong frame that is not blue.
 */
export const samples: Sample[] = [
  {
    prompt: "Desert mesas at dusk, warm sky fading to navy, wide and very still",
    tool: "text-to-image",
    aspect: "4:3",
    art: "mesa-2",
  },
  {
    prompt: "Blue hour over layered mountain ridges, the sun just under the horizon, long lens",
    tool: "text-to-image",
    aspect: "16:9",
    art: "blue-3",
  },
  {
    prompt: "Slow push in on a ridge line as the last light goes, mist settling in the valleys",
    tool: "text-to-video",
    aspect: "16:9",
    art: "ridges-2",
  },
  {
    prompt: "A cliff above the sea at sunset, shot vertical for a phone screen",
    tool: "text-to-video",
    aspect: "9:16",
    art: "sea-5",
  },
  {
    prompt: "Cold morning over a frozen lake, pale sun, one dark tree line",
    tool: "text-to-image",
    aspect: "1:1",
    art: "lake-2",
  },
];
