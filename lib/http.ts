import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";

/** Throw this anywhere in a route to send a clean error to the browser. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

type Handler<C> = (req: NextRequest, ctx: C) => Promise<Response>;

/** Wraps a route: blocks cross-site writes and turns thrown errors into JSON. */
export function handle<C = unknown>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD") {
        const origin = req.headers.get("origin");
        const hosts = [req.headers.get("host"), req.headers.get("x-forwarded-host")];
        if (origin && !hosts.includes(new URL(origin).host)) {
          throw new HttpError(403, "This request came from another site and was blocked.");
        }
      }
      return await fn(req, ctx);
    } catch (e) {
      // Next.js probes GET routes at build time; let that signal pass through.
      if ((e as { digest?: string }).digest === "HANGING_PROMISE_REJECTION") throw e;
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      if (e instanceof ZodError) {
        return json({ error: e.issues[0]?.message ?? "Check the form and try again." }, 400);
      }
      if (e instanceof SyntaxError) return json({ error: "The request was not valid JSON." }, 400);
      console.error(e);
      return json({ error: "Something went wrong on our side. Try again in a moment." }, 500);
    }
  };
}

// Simple in-memory limiter. On serverless hosts each instance counts on its
// own, so treat this as a first line of defence, not the only one.
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(req: NextRequest, name: string, max: number, windowMs: number) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${name}:${ip}`;
  const now = Date.now();
  const hit = hits.get(key);
  if (!hit || hit.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return;
  }
  hit.count += 1;
  if (hit.count > max) {
    const minutes = Math.max(1, Math.ceil((hit.reset - now) / 60000));
    throw new HttpError(429, `Too many attempts. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`);
  }
}

/** Public base URL of the site, for payment redirects. */
export function siteUrl(req: NextRequest): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
