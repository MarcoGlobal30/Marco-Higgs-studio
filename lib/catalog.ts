// The tools and models the studio offers. Safe to import in the browser:
// provider endpoints and request mapping live in catalog.server.ts.
//
// Pricing rule: one credit covers about $0.01 of provider cost, so a model
// that costs you $0.08 per image is priced at 8 credits. What you charge per
// credit (config.ts packs) is your margin.

export type Kind = "image" | "video";

export interface Params {
  prompt: string;
  imageUrl?: string;
  aspect?: string;
  duration?: number;
  resolution?: string;
  count?: number;
  audio?: boolean;
  scale?: number;
  motion?: string;
}

export interface Model {
  id: string;
  name: string;
  blurb: string;
  aspects?: readonly string[];
  durations?: readonly number[];
  resolutions?: readonly string[];
  maxCount?: number;
  scales?: readonly number[];
  audio?: boolean;
  credits: (p: Params) => number;
}

export interface Tool {
  id: string;
  name: string;
  kind: Kind;
  gives: string;
  gets: string;
  prompt: "required" | "optional" | "none";
  image: boolean;
  motion?: boolean;
  models: Model[];
}

const n = (p: Params) => Math.max(1, p.count ?? 1);
const perRes = (p: Params, table: Record<string, number>, fallback: number) =>
  table[p.resolution ?? ""] ?? fallback;

export const tools: Tool[] = [
  {
    id: "text-to-image",
    name: "Text to image",
    kind: "image",
    gives: "A written description",
    gets: "Up to 4 stills",
    prompt: "required",
    image: false,
    models: [
      {
        id: "nano-banana-2",
        name: "Nano Banana 2",
        blurb: "Best detail and text rendering",
        aspects: ["16:9", "1:1", "9:16", "4:3", "3:4", "21:9"],
        resolutions: ["1K", "2K", "4K"],
        maxCount: 4,
        credits: (p) => n(p) * perRes(p, { "1K": 8, "2K": 12, "4K": 16 }, 8),
      },
      {
        id: "flux-schnell",
        name: "FLUX Schnell",
        blurb: "Fast, cheap drafts",
        aspects: ["16:9", "1:1", "9:16", "4:3", "3:4"],
        maxCount: 4,
        credits: (p) => n(p) * 1,
      },
    ],
  },
  {
    id: "text-to-video",
    name: "Text to video",
    kind: "video",
    gives: "A written description",
    gets: "A clip up to 15 seconds",
    prompt: "required",
    image: false,
    motion: true,
    models: [
      {
        id: "h3-max",
        name: "MiniMax H3 Max",
        blurb: "Fast clips with sound",
        aspects: ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"],
        durations: [5, 8, 10, 15],
        resolutions: ["768P", "480P", "1080P"],
        credits: (p) =>
          Math.ceil((p.duration ?? 5) * perRes(p, { "480P": 5, "768P": 8, "1080P": 16 }, 8)),
      },
    ],
  },
  {
    id: "image-to-video",
    name: "Image to video",
    kind: "video",
    gives: "A still, plus optional direction",
    gets: "A clip that starts on your frame",
    prompt: "optional",
    image: true,
    motion: true,
    models: [
      {
        id: "kling-o3",
        name: "Kling 3.0",
        blurb: "Holds the look of your frame",
        durations: [5, 3, 8, 10, 15],
        audio: true,
        credits: (p) => Math.ceil((p.duration ?? 5) * (p.audio ? 11.2 : 8.4)),
      },
    ],
  },
  {
    id: "edit-image",
    name: "Edit image",
    kind: "image",
    gives: "A still and what to change",
    gets: "The edited still",
    prompt: "required",
    image: true,
    models: [
      {
        id: "nano-banana-2-edit",
        name: "Nano Banana 2",
        blurb: "Change, add or remove with words",
        resolutions: ["1K", "2K", "4K"],
        credits: (p) => perRes(p, { "1K": 8, "2K": 12, "4K": 16 }, 8),
      },
    ],
  },
  {
    id: "upscale",
    name: "Upscale",
    kind: "image",
    gives: "A still",
    gets: "The same still, 2x or 4x larger",
    prompt: "none",
    image: true,
    models: [
      {
        id: "topaz-upscale",
        name: "Topaz",
        blurb: "Sharper and larger, same picture",
        scales: [2, 4],
        credits: (p) => ((p.scale ?? 2) >= 4 ? 16 : 8),
      },
    ],
  },
  {
    id: "remove-background",
    name: "Remove background",
    kind: "image",
    gives: "A still",
    gets: "A cut-out on transparency",
    prompt: "none",
    image: true,
    models: [
      {
        id: "bria-rmbg",
        name: "Bria RMBG 2.0",
        blurb: "Clean edges, licensed training data",
        credits: () => 2,
      },
    ],
  },
];

/** Camera directions added to the prompt for video tools. */
export const motions = [
  { id: "none", name: "No direction", text: "" },
  { id: "static", name: "Locked off", text: "Static locked-off camera on a tripod, no camera movement." },
  { id: "push-in", name: "Push in", text: "Slow, steady dolly push-in toward the subject." },
  { id: "pull-back", name: "Pull back", text: "Slow dolly pull-back that reveals the surroundings." },
  { id: "orbit", name: "Orbit", text: "Smooth orbit around the subject, keeping it centred." },
  { id: "crane-up", name: "Crane up", text: "Crane shot rising from ground level to a high wide view." },
  { id: "handheld", name: "Handheld", text: "Handheld camera with natural, subtle shake, documentary feel." },
  { id: "tracking", name: "Tracking", text: "Tracking shot moving alongside the subject at its pace." },
  { id: "fpv", name: "FPV dive", text: "Fast first-person drone dive through the scene." },
  { id: "dolly-zoom", name: "Dolly zoom", text: "Dolly zoom: the camera moves in while the lens widens, background stretching." },
] as const;

export function findTool(id: string | null | undefined): Tool | undefined {
  return tools.find((t) => t.id === id);
}

export function findModel(tool: Tool, id: string | null | undefined): Model {
  return tool.models.find((m) => m.id === id) ?? tool.models[0];
}

const pick = <T,>(value: T | undefined, allowed: readonly T[] | undefined): T | undefined =>
  allowed ? (value !== undefined && allowed.includes(value) ? value : allowed[0]) : undefined;

/** Snap whatever the client sent onto values this model actually supports. */
export function normalize(tool: Tool, model: Model, raw: Partial<Params>): Params {
  return {
    prompt: tool.prompt === "none" ? "" : (raw.prompt ?? "").trim().slice(0, 2000),
    imageUrl: tool.image ? raw.imageUrl : undefined,
    aspect: pick(raw.aspect, model.aspects),
    duration: pick(raw.duration, model.durations),
    resolution: pick(raw.resolution, model.resolutions),
    scale: pick(raw.scale, model.scales),
    count: model.maxCount ? Math.min(model.maxCount, Math.max(1, Math.round(raw.count ?? 1))) : undefined,
    audio: model.audio ? Boolean(raw.audio) : undefined,
    motion: tool.motion && motions.some((m) => m.id === raw.motion) ? raw.motion : undefined,
  };
}

/**
 * Cheapest way to run a tool, for "from N credits" labels. Tries every option
 * the price can depend on, so the label is a true minimum, not the default.
 */
export function priceFrom(tool: Tool): number {
  const each = <T,>(xs: readonly T[] | undefined): (T | undefined)[] => (xs?.length ? [...xs] : [undefined]);
  let min = Infinity;
  for (const m of tool.models)
    for (const duration of each(m.durations))
      for (const resolution of each(m.resolutions))
        for (const scale of each(m.scales))
          for (const audio of m.audio ? [false, true] : [undefined])
            min = Math.min(min, m.credits(normalize(tool, m, { duration, resolution, scale, audio })));
  return min;
}
