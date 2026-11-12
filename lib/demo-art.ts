// Procedural dusk landscapes as SVG. Used for demo-mode "generations" and for
// the sample strip on the landing page until you add real work to show.

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// sky top, sky middle, horizon glow, sun, far ridge, middle ridge, near ridge
const palettes = [
  ["#0A1245", "#2B3FBF", "#F2A65A", "#FFE3B0", "#22339A", "#141F6B", "#080F3A"],
  ["#1B0F3B", "#6B2D8C", "#FF8A5B", "#FFD9A0", "#4A2278", "#2B1452", "#150A2E"],
  ["#06243A", "#1F6F8B", "#F6D8A8", "#FFF4D6", "#17566E", "#0C3547", "#06202C"],
  ["#0E1B2E", "#34558B", "#E8B4B8", "#FFE9E0", "#2A4270", "#172743", "#0D1728"],
  ["#2A0F1F", "#B5364A", "#FFC46B", "#FFF0C2", "#7A2238", "#461326", "#280A16"],
  ["#081B33", "#1F3BFF", "#9CC4FF", "#F4F8FF", "#1A2FB8", "#101D75", "#070D3B"],
];

const sizes: Record<string, [number, number]> = {
  "16:9": [1280, 720],
  "9:16": [720, 1280],
  "1:1": [1024, 1024],
  "4:3": [1152, 864],
  "3:4": [864, 1152],
  "21:9": [1512, 648],
};

export interface ArtOptions {
  seed: string;
  aspect?: string;
  move?: boolean;
  label?: boolean;
}

export function demoArt({ seed, aspect = "16:9", move = false, label = false }: ArtOptions): string {
  const [w, h] = sizes[aspect] ?? sizes["16:9"];
  const r = rng(hash(seed));
  const [top, mid, glow, sun, far, middle, near] = palettes[Math.floor(r() * palettes.length)];
  const id = `a${hash(seed).toString(36)}`;
  const horizon = h * (0.56 + r() * 0.1);
  const sunX = w * (0.2 + r() * 0.6);
  const sunY = horizon - h * (0.02 + r() * 0.14);
  const sunR = Math.min(w, h) * (0.05 + r() * 0.06);

  const ridge = (base: number, amp: number, fill: string, drift: number) => {
    const p1 = r() * Math.PI * 2;
    const p2 = r() * Math.PI * 2;
    const f1 = 1.2 + r() * 1.6;
    const f2 = 3.5 + r() * 3;
    const x0 = -w * 0.15;
    const x1 = w * 1.15;
    const steps = 48;
    let d = `M${x0.toFixed(0)},${h}`;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y =
        base -
        amp * (0.55 + 0.45 * Math.sin(p1 + t * Math.PI * 2 * f1)) -
        amp * 0.22 * Math.sin(p2 + t * Math.PI * 2 * f2);
      d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    d += ` L${x1.toFixed(0)},${h} Z`;
    const anim = move
      ? `<animateTransform attributeName="transform" type="translate" values="0 0; ${drift} 0; 0 0" dur="${
          14 + Math.abs(drift) / 6
        }s" repeatCount="indefinite"/>`
      : "";
    return `<path d="${d}" fill="${fill}">${anim}</path>`;
  };

  let stars = "";
  const starCount = 24 + Math.floor(r() * 30);
  for (let i = 0; i < starCount; i++) {
    stars += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * horizon * 0.7).toFixed(0)}" r="${(
      0.6 +
      r() * 1.3
    ).toFixed(1)}" fill="#fff" opacity="${(0.15 + r() * 0.5).toFixed(2)}"/>`;
  }

  const sunAnim = move
    ? `<animate attributeName="cy" values="${sunY.toFixed(0)};${(sunY - h * 0.05).toFixed(0)};${sunY.toFixed(
        0,
      )}" dur="16s" repeatCount="indefinite"/>`
    : "";
  const fs = Math.round(Math.min(w, h) * 0.026);
  const tag = label
    ? `<g font-family="Helvetica, Arial, sans-serif" font-size="${fs}" fill="#fff"><rect x="0" y="${
        h - fs * 2.6
      }" width="${w}" height="${fs * 2.6}" fill="#000" opacity=".45"/><text x="${fs}" y="${
        h - fs * 0.95
      }">Demo ${move ? "clip" : "frame"}: placeholder art, not a model output</text></g>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${glow}"/></linearGradient>
<radialGradient id="${id}g"><stop offset="0" stop-color="${sun}" stop-opacity=".85"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient>
<filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${
    hash(seed) % 97
  }"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .09 0"/></filter>
<clipPath id="${id}c"><rect width="${w}" height="${h}"/></clipPath>
</defs>
<g clip-path="url(#${id}c)">
<rect width="${w}" height="${horizon + 2}" fill="url(#${id}s)"/>
<rect y="${horizon}" width="${w}" height="${h - horizon}" fill="${near}"/>
${stars}
<circle cx="${sunX.toFixed(0)}" cy="${sunY.toFixed(0)}" r="${(sunR * 3.4).toFixed(0)}" fill="url(#${id}g)">${sunAnim}</circle>
<circle cx="${sunX.toFixed(0)}" cy="${sunY.toFixed(0)}" r="${sunR.toFixed(0)}" fill="${sun}">${sunAnim}</circle>
${ridge(horizon + h * 0.04, h * 0.2, far, Math.round(w * 0.02))}
${ridge(horizon + h * 0.16, h * 0.17, middle, -Math.round(w * 0.04))}
${ridge(horizon + h * 0.32, h * 0.16, near, Math.round(w * 0.07))}
<rect width="${w}" height="${h}" filter="url(#${id}n)"/>
${tag}
</g>
</svg>`;
}
