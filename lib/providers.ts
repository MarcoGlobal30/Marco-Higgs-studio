// The only file that talks to a model provider. Today that is fal.ai, plus a
// built-in demo provider that returns placeholder art so the whole site works
// before you have an API key. To add another provider (Replicate, your own GPU
// running ComfyUI, ...) implement the same three functions and return it from
// provider().

import { randomUUID } from "node:crypto";
import { fal } from "@fal-ai/client";
import type { Generation, Output } from "./store";

export interface JobState {
  state: "queued" | "running" | "done" | "failed";
  data?: unknown;
  error?: string;
}

export interface Provider {
  name: "fal" | "demo";
  submit(endpoint: string, input: Record<string, unknown>): Promise<string>;
  check(gen: Generation): Promise<JobState>;
  upload(file: File): Promise<string>;
}

let configured = false;
function client() {
  if (!configured) {
    fal.config({ credentials: process.env.FAL_KEY });
    configured = true;
  }
  return fal;
}

/** Pulls a readable message out of a provider error. */
export function providerMessage(e: unknown): string {
  const err = e as { status?: number; message?: string; body?: { detail?: unknown } };
  const detail = err.body?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  if (err.status === 401 || err.status === 403) return "The model provider rejected the API key.";
  return err.message || "The model provider returned an error.";
}

const falProvider: Provider = {
  name: "fal",
  async submit(endpoint, input) {
    const { request_id } = await client().queue.submit(endpoint, { input });
    return request_id;
  },
  async check(gen) {
    const status = await client().queue.status(gen.endpoint, {
      requestId: gen.requestId!,
      logs: false,
    });
    if (status.status === "IN_QUEUE") return { state: "queued" };
    if (status.status === "IN_PROGRESS") return { state: "running" };
    try {
      const result = await client().queue.result(gen.endpoint, { requestId: gen.requestId! });
      return { state: "done", data: result.data };
    } catch (e) {
      return { state: "failed", error: providerMessage(e) };
    }
  },
  async upload(file) {
    return client().storage.upload(file);
  },
};

/** Marker used in place of a real upload URL while in demo mode. */
export const DEMO_UPLOAD = "demo://upload";

const demoProvider: Provider = {
  name: "demo",
  async submit() {
    return `demo-${randomUUID()}`;
  },
  async check(gen) {
    const elapsed = Date.now() - new Date(gen.createdAt).getTime();
    const total = gen.kind === "video" ? 7000 : 2500;
    if (elapsed < total * 0.3) return { state: "queued" };
    if (elapsed < total) return { state: "running" };
    return { state: "done", data: { demo: true } };
  },
  async upload() {
    return DEMO_UPLOAD;
  },
};

export const demoMode = () => !process.env.FAL_KEY;

export function provider(name?: "fal" | "demo"): Provider {
  if (name === "demo") return demoProvider;
  if (name === "fal") return falProvider;
  return demoMode() ? demoProvider : falProvider;
}

/** Placeholder outputs for demo mode: generated art, clearly labelled. */
export function demoOutputs(gen: Generation): Output[] {
  const count = gen.params.count ?? 1;
  return Array.from({ length: count }, (_, i) => ({
    url: `/api/demo-art?seed=${gen.id}-${i}&ar=${encodeURIComponent(gen.params.aspect ?? "16:9")}${
      gen.kind === "video" ? "&move=1" : ""
    }&label=1`,
    type: gen.kind,
    demo: true,
  }));
}
