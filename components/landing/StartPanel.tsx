"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { findTool, priceFrom } from "@/lib/catalog";
import { billing, samples, type Sample } from "@/lib/config";
import { useSession } from "@/components/session";

const KINDS = [
  { tool: "text-to-image", label: "Still" },
  { tool: "text-to-video", label: "Clip" },
] as const;

type ToolId = (typeof KINDS)[number]["tool"];

const MAX_PROMPT = 1500;

function frameSrc(sample: Sample, index: number): string {
  const seed = sample.art ?? `landing-${index}`;
  return sample.image ?? `/api/demo-art?seed=${encodeURIComponent(seed)}&ar=${encodeURIComponent(sample.aspect)}`;
}

const credits = (n: number) => `${n} ${n === 1 ? "credit" : "credits"}`;

function kindLabel(tool: ToolId): string {
  return KINDS.find((k) => k.tool === tool)?.label ?? "Still";
}

/**
 * The top of the landing page: headline (passed in as children), the prompt
 * box, the monitor and the strip of example prompts. They share one piece of
 * state, the selected example, so they live in one client component.
 */
export function StartPanel({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useSession();
  const promptId = useId();
  const hintId = useId();
  const textarea = useRef<HTMLTextAreaElement>(null);

  const [tool, setTool] = useState<ToolId>("text-to-image");
  const [prompt, setPrompt] = useState("");
  const [selected, setSelected] = useState(0);

  const shown = samples[selected] ?? samples[0];
  const usesPlaceholders = samples.some((s) => !s.image);

  // Logged-out visitors make an account first and come straight back here.
  const go = (target: string) => {
    router.push(!loading && !user ? `/signup?next=${encodeURIComponent(target)}` : target);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = prompt.trim().slice(0, MAX_PROMPT);
    const query = new URLSearchParams({ tool });
    if (text) query.set("prompt", text);
    go(`/studio?${query}`);
  };

  const pickSample = (index: number) => {
    const sample = samples[index];
    setSelected(index);
    setTool(sample.tool);
    setPrompt(sample.prompt);
    textarea.current?.focus({ preventScroll: true });
  };

  const from = (id: ToolId) => {
    const t = findTool(id);
    return t ? priceFrom(t) : 0;
  };

  return (
    <>
      <section className="wrap pt-10 md:pt-16 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:items-start">
        <div>
          {children}

          <form onSubmit={submit} className="mt-8 max-w-xl">
            <label htmlFor={promptId} className="label">
              What should we shoot?
            </label>
            <textarea
              id={promptId}
              ref={textarea}
              className="field"
              rows={4}
              maxLength={MAX_PROMPT}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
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
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => go("/studio?tool=image-to-video")}
              >
                Start from a photo
              </button>
            </div>
            <p id={hintId} className="hint mt-3">
              {!loading && !user
                ? billing.signupBonus > 0
                  ? `You make a free account first. It comes with ${billing.signupBonus} credits.`
                  : "You make a free account first."
                : "You see the exact cost in the studio before anything is charged."}
            </p>
          </form>
        </div>

        <figure className="monitor on-slate">
          <figcaption className="monitor-bar">
            <span className="font-semibold">{kindLabel(shown.tool)}</span>
            <span className="text-on-slate-soft num">{shown.aspect}</span>
            <span className="ml-auto text-on-slate-soft num">
              from {credits(from(shown.tool))}
            </span>
          </figcaption>
          <div className="monitor-stage p-4 md:p-6">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG placeholder art from an API route */}
            <img
              key={selected}
              src={frameSrc(shown, selected)}
              alt={shown.image ? shown.prompt : `Placeholder art for: ${shown.prompt}`}
              className="rounded-[4px] w-auto max-h-[26rem]"
            />
          </div>
          <p className="px-4 py-3 text-[0.9375rem] text-on-slate border-t border-slate-line">
            {shown.prompt}
          </p>
        </figure>
      </section>

      <section className="wrap mt-14 md:mt-20" aria-labelledby="ideas-title">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="ideas-title" className="font-semibold text-lg">
            Prompts to start from
          </h2>
          {usesPlaceholders && (
            <p className="hint">The frames here are placeholder art, not model results.</p>
          )}
        </div>
        <ul className="mt-3 -mx-2 flex gap-2 overflow-x-auto pb-3 snap-x">
          {samples.map((s, i) => (
            <li key={s.prompt} className="snap-start flex-none w-[min(16rem,72vw)]">
              <button
                type="button"
                onClick={() => pickSample(i)}
                aria-pressed={selected === i}
                className="group block w-full text-left rounded-md p-2 aria-pressed:bg-paper aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-ink"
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
