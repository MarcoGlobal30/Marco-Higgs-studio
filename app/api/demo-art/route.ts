import type { NextRequest } from "next/server";
import { demoArt } from "@/lib/demo-art";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const svg = demoArt({
    seed: (q.get("seed") ?? "demo").slice(0, 80),
    aspect: q.get("ar") ?? "16:9",
    move: q.get("move") === "1",
    label: q.get("label") === "1",
  });
  return new Response(svg, {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=31536000, immutable",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
