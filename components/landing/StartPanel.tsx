"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { findTool, priceFrom } from "@/lib/catalog";
import { DRAFT_KEY } from "@/lib/client";
import { billing, samples, type Sample } from "@/lib/config";
import { useSession } from "@/components/session";

const KINDS = [
  { tool: "text-to-image", label: "Still" },
  { tool: "text-to-video", label: "Clip" },
] as const;

type ToolId = (typeof KINDS)[number]["tool"];

const MAX_PROMPT = 1500;
/** Longer prompts travel through sessionStorage, so the URL stays short enough for every host. */
const MAX_URL_PROMPT = 2000;

const PHOTO_TARGET = "/studio?tool=image-to-video";

function frameSrc(sample: Sample, index: number): string {
  const seed = sample.art ?? `landing-${index}`;
  return sample.image ?? `/api/demo-art?seed=${encodeURIComponent(seed)}&ar=${encodeURIComponent(sample.aspect)}`;
}

const credits = (n: number) => `${n} ${n === 1 ? "credit" : "credits"}`;

function kindLabel(tool: ToolId): string {
  return KINDS.find((k) => k.tool === tool)?.label ?? "Still";
}

function from(id: ToolId): number {
  const t = findTool(id);
  return t ? priceFrom(t) : 0;
}

const signupFor = (target: string) => `/signup?next=${encodeURIComponent(target)}`;

/**
 * The top of the landing page: the headline row, the prompt box, the monitor
 * and the strip of example prompts. They share one piece of state, the
 * selected example, so they live in one client component.
 */
export function StartPanel({ headline, children }: { headline: React.ReactNode; children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useSession();
  const promptId = useId();
  const hintId = useId();
  const monitor = useRef<HTMLElement>(null);
  const pending = useRef<string | null>(null);

  const [tool, setTool] = useState<ToolId>(samples[0]?.tool ?? "text-to-image");
  const [prompt, setPrompt] = useState("");
  const [selected, setSelected] = useState(0);
  // The visitor's own text, kept when an example replaces it, so they can get it back.
  const [replaced, setReplaced] = useState<string | null>(null);

  const shown = samples[selected] ?? samples[0];

  // Logged-out visitors make an account first and come straight back to the studio.
  // Until the session check answers, hold the click instead of guessing.
  const go = (target: string) => {
    if (loading) {
      pending.current = target;
      return;
    }
    router.push(user ? target : signupFor(target));
  };

  useEffect(() => {
    const target = pending.current;
    if (!target || loading) return;
    pending.current = null;
    router.push(user ? target : signupFor(target));
  }, [loading, user, router]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = prompt.trim().slice(0, MAX_PROMPT);
    const query = new URLSearchParams({ tool });
    if (text && encodeURIComponent(text).length > MAX_URL_PROMPT) {
      try {
        sessionStorage.setItem(DRAFT_KEY, text);
        query.set("draft", "1");
      } catch {
        query.set("prompt", text.slice(0, 300));
      }
    } else if (text) {
      query.set("prompt", text);
    }
    // An example's shape (vertical, square...) goes along while its text is unchanged.
    if (text && text === shown.prompt && tool === shown.tool) query.set("aspect", shown.aspect);
    go(`/studio?${query}`);
  };

  const pickSample = (index: number) => {
    const sample = samples[index];
    const own = prompt.trim();
    if (own && !samples.some((s) => s.prompt === own)) setReplaced(prompt);
    setSelected(index);
    setTool(sample.tool);
    setPrompt(sample.prompt);
    // Keep focus on the example; just make sure its result is on screen.
    monitor.current?.scrollIntoView({ block: "nearest" });
  };

  const signupHint =
    billing.signupBonus > 0
      ? `You make a free account first. It comes with ${billing.signupBonus} credits.`
      : "You make a free account first.";

  return (
    <>
      <section className="wrap pt-10 md:pt-16 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-14 lg:gap-y-10 lg:items-start">
        <div className="lg:col-span-2">{headline}</div>

        <div>
          {children}

          <form onSubmit={submit} className="mt-8 max-w-xl">
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor={promptId} className="label">
                What should we shoot?
              </label>
              {replaced !== null && (
                <button
                  type="button"
                  className="hint underline underline-offset-2 min-h-11 -my-3"
                  onClick={() => {
                    setPrompt(replaced);
                    setReplaced(null);
                  }}
                >
                  Bring back my text
                </button>
              )}
            </div>
            <textarea
              id={promptId}
              className="field"
              rows={4}
              maxLength={MAX_PROMPT}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setReplaced(null);
              }}
              placeholder="A lighthouse at blue hour, waves breaking below, slow push in"
              aria-describedby={hintId}
            />

            <fieldset className="mt-4">
              <legend className="label">Make a</legend>
              <div className="flex flex-wrap gap-2">
                {KINDS.map((k) => (
                  <button
                    key={k.tool}
                    type="button"
                    className="chip min-h-11 num"
                    aria-pressed={tool === k.tool}
                    onClick={() => setTool(k.tool)}
                  >
                    {k.label}, from {credits(from(k.tool))}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button type="submit" className="btn btn-primary">
                Generate
              </button>
              <Link
                href={user ? PHOTO_TARGET : signupFor(PHOTO_TARGET)}
                className="btn btn-quiet"
                onClick={(e) => {
                  if (loading) {
                    e.preventDefault();
                    go(PHOTO_TARGET);
                  }
                }}
              >
                Start from a photo
              </Link>
            </div>
            <p id={hintId} className="hint mt-3">
              {loading || !user ? signupHint : "You see the exact cost in the studio before anything is charged."}
            </p>
          </form>
        </div>

        <figure ref={monitor} className="monitor on-slate scroll-mt-4">
          <figcaption className="monitor-bar">
            <span className="font-semibold">{kindLabel(shown.tool)}</span>
            <span className="text-on-slate-soft num">{shown.aspect}</span>
            {!shown.image && <span className="text-on-slate-soft">Placeholder art</span>}
            <span className="ml-auto text-on-slate-soft num">from {credits(from(shown.tool))}</span>
          </figcaption>
          <div className="monitor-stage p-4 md:p-6 max-md:aspect-square">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG placeholder art from an API route */}
            <img
              key={selected}
              src={frameSrc(shown, selected)}
              alt={shown.image ? shown.prompt : `Placeholder art for: ${shown.prompt}`}
              className="rounded-[4px] w-auto max-h-[26rem] max-md:max-h-[calc(92vw-2.25rem)]"
            />
          </div>
          <p className="px-4 py-3 text-[0.9375rem] text-on-slate border-t border-slate-line" aria-live="polite">
            {shown.prompt}
          </p>
        </figure>
      </section>

      <section className="wrap mt-14 md:mt-20" aria-labelledby="ideas-title">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="ideas-title" className="font-semibold text-lg">
            Prompts to start from
          </h2>
          {samples.some((s) => !s.image) && (
            <p className="hint">The frames here are placeholder art, not model results.</p>
          )}
        </div>
        <ul className="mt-3 -mx-2 flex gap-2 overflow-x-auto pb-3 snap-x lg:grid lg:grid-flow-col lg:auto-cols-fr lg:overflow-visible">
          {samples.map((s, i) => (
            <li key={s.prompt} className="snap-start flex-none w-[min(16rem,72vw)] lg:w-auto">
              <button
                type="button"
                onClick={() => pickSample(i)}
                aria-pressed={selected === i}
                className="group block w-full text-left rounded-md p-2 focus-visible:outline-offset-[-2px] aria-pressed:bg-paper aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-ink"
              >
                <span className="frame h-36" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element -- SVG placeholder art from an API route */}
                  <img src={frameSrc(s, i)} alt="" loading="lazy" />
                </span>
                <span className="mt-2 block text-[0.9375rem] leading-snug line-clamp-2 group-hover:underline underline-offset-2">
                  {s.prompt}
                </span>
                <span className="hint num">
                  {kindLabel(s.tool)}, {s.aspect}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
