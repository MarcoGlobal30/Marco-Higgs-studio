// Server-only half of the catalog: which provider endpoint each model maps to,
// how our settings become that endpoint's input, and where its output URLs are.
//
// Endpoint IDs and input fields were checked against fal.ai's model pages in
// November 2026. Providers rename and retire models often: if a tool starts
// failing, open the model's page at fal.ai/models/<endpoint> and update here.

import { motions, type Params } from "./catalog";

interface Backend {
  endpoint: string;
  input: (p: Params) => Record<string, unknown>;
  urls: (data: unknown) => string[];
}

type Files = { images?: { url: string }[]; image?: { url: string }; video?: { url: string } };
const images = (d: unknown) => ((d as Files).images ?? []).map((i) => i.url);
const image = (d: unknown) => [(d as Files).image?.url].filter(Boolean) as string[];
const video = (d: unknown) => [(d as Files).video?.url].filter(Boolean) as string[];

const fluxSize: Record<string, string> = {
  "1:1": "square_hd",
  "16:9": "landscape_16_9",
  "9:16": "portrait_16_9",
  "4:3": "landscape_4_3",
  "3:4": "portrait_4_3",
};

/** Prompt plus the chosen camera direction. */
export function directed(p: Params): string {
  const motion = motions.find((m) => m.id === p.motion);
  return [p.prompt, motion?.text].filter(Boolean).join(" ").trim();
}

export const backends: Record<string, Backend> = {
  "nano-banana-2": {
    endpoint: "fal-ai/nano-banana-2",
    input: (p) => ({
      prompt: p.prompt,
      num_images: p.count ?? 1,
      aspect_ratio: p.aspect ?? "16:9",
      resolution: p.resolution ?? "1K",
      output_format: "png",
    }),
    urls: images,
  },
  "flux-schnell": {
    endpoint: "fal-ai/flux/schnell",
    input: (p) => ({
      prompt: p.prompt,
      image_size: fluxSize[p.aspect ?? "16:9"] ?? "landscape_16_9",
      num_images: p.count ?? 1,
      enable_safety_checker: true,
    }),
    urls: images,
  },
  "h3-max": {
    endpoint: "minimax/h3-max/text-to-video",
    input: (p) => ({
      prompt: directed(p),
      prompt_expansion_mode: "balanced",
      duration: p.duration ?? 5,
      resolution: p.resolution ?? "768P",
      aspect_ratio: p.aspect ?? "16:9",
      enable_safety_checker: true,
    }),
    urls: video,
  },
  "kling-o3": {
    endpoint: "fal-ai/kling-video/o3/standard/image-to-video",
    input: (p) => ({
      image_url: p.imageUrl,
      prompt: directed(p) || "Bring this frame to life with natural, subtle motion.",
      duration: String(p.duration ?? 5),
      generate_audio: Boolean(p.audio),
      enable_safety_checker: true,
    }),
    urls: video,
  },
  "nano-banana-2-edit": {
    endpoint: "fal-ai/nano-banana-2/edit",
    input: (p) => ({
      prompt: p.prompt,
      image_urls: [p.imageUrl],
      num_images: 1,
      aspect_ratio: "auto",
      resolution: p.resolution ?? "1K",
      output_format: "png",
    }),
    urls: images,
  },
  "topaz-upscale": {
    endpoint: "fal-ai/topaz/upscale/image",
    input: (p) => ({
      image_url: p.imageUrl,
      upscale_factor: p.scale ?? 2,
      model: "Standard V2",
      output_format: "png",
    }),
    urls: image,
  },
  "bria-rmbg": {
    endpoint: "fal-ai/bria/background/remove",
    input: (p) => ({ image_url: p.imageUrl }),
    urls: image,
  },
};
