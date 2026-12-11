"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Gate } from "@/components/Gate";
import { Media } from "@/components/Media";
import { VerifyNotice } from "@/components/Recover";
import { useSession } from "@/components/session";
import { findModel, findTool, motions, normalize, tools, type Tool } from "@/lib/catalog";
import { api, formatCredits, message, shrinkImage } from "@/lib/client";
import type { PublicGeneration } from "@/lib/generations";

const POLL_MS = 2500;
const pending = (g: PublicGeneration) => g.status === "queued" || g.status === "running";
const credits = (n: number) => `${formatCredits(n)} credit${n === 1 ? "" : "s"}`;
const toolName = (id: string) => findTool(id)?.name ?? id;

function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
  format = String,
}: {
  label: string;
  options: readonly T[];
  value: T | undefined;
  onChange: (v: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" className="chip num" aria-pressed={value === o} onClick={() => onChange(o)}>
            {format(o)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function StudioInner() {
  const search = useSearchParams();
  const { user, demo, setCredits } = useSession();

  const [toolId, setToolId] = useState(() => findTool(search.get("tool"))?.id ?? tools[0].id);
  const tool = findTool(toolId) as Tool;
  const [modelId, setModelId] = useState(tool.models[0].id);
  const model = findModel(tool, modelId);

  const [prompt, setPrompt] = useState(search.get("prompt") ?? "");
  const [imageUrl, setImageUrl] = useState<string>();
  const [imagePreview, setImagePreview] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [motion, setMotion] = useState("none");
  const [aspect, setAspect] = useState<string>();
  const [duration, setDuration] = useState<number>();
  const [resolution, setResolution] = useState<string>();
  const [scale, setScale] = useState<number>();
  const [count, setCount] = useState(1);
  const [audio, setAudio] = useState(false);

  const [takes, setTakes] = useState<PublicGeneration[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);

  const params = useMemo(
    () =>
      normalize(tool, model, {
        prompt,
        imageUrl,
        aspect,
        duration,
        resolution,
        scale,
        count,
        audio,
        motion: motion === "none" ? undefined : motion,
      }),
    [tool, model, prompt, imageUrl, aspect, duration, resolution, scale, count, audio, motion],
  );
  const cost = model.credits(params);
  const owner = user?.role === "owner";
  const short = !owner && (user?.credits ?? 0) < cost;

  function switchTool(id: string, input?: { url: string }) {
    const next = findTool(id);
    if (!next) return;
    setToolId(next.id);
    setModelId(next.models[0].id);
    setError(undefined);
    if (input) {
      setImageUrl(input.url);
      setImagePreview(input.url);
    }
    if (next.prompt === "none") setPrompt("");
  }

  // Recent takes.
  useEffect(() => {
    api<{ generations: PublicGeneration[] }>("/api/generations?limit=12")
      .then((r) => {
        setTakes(r.generations);
        setSelectedId((s) => s ?? r.generations[0]?.id);
      })
      .catch((e) => setError(message(e)));
  }, []);

  const merge = useCallback((g: PublicGeneration) => {
    setTakes((list) => {
      const i = list.findIndex((x) => x.id === g.id);
      if (i === -1) return [g, ...list].slice(0, 12);
      const copy = list.slice();
      copy[i] = g;
      return copy;
    });
  }, []);

  // Poll every pending take until it settles.
  const pendingIds = takes.filter(pending).map((g) => g.id).join(",");
  useEffect(() => {
    if (!pendingIds) return;
    const timer = setInterval(() => {
      for (const id of pendingIds.split(",")) {
        api<{ generation: PublicGeneration; credits: number }>(`/api/generations/${id}`)
          .then((r) => {
            merge(r.generation);
            if (r.generation.refunded) setCredits(r.credits);
          })
          .catch(() => {});
      }
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [pendingIds, merge, setCredits]);

  async function upload(file: File) {
    setError(undefined);
    setUploading(true);
    const local = URL.createObjectURL(file);
    try {
      const form = new FormData();
      form.append("file", await shrinkImage(file));
      const r = await api<{ url: string }>("/api/upload", { form });
      setImageUrl(r.url);
      setImagePreview(local);
    } catch (e) {
      URL.revokeObjectURL(local);
      setError(message(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    setSubmitting(true);
    try {
      const r = await api<{ generation: PublicGeneration }>("/api/generate", {
        body: { toolId: tool.id, modelId: model.id, ...params },
      });
      merge(r.generation);
      setSelectedId(r.generation.id);
      if (!owner && user) setCredits(user.credits - r.generation.cost);
      if (r.generation.status === "failed") setError(r.generation.error);
    } catch (err) {
      setError(message(err));
    } finally {
      setSubmitting(false);
    }
  }

  const selected = takes.find((g) => g.id === selectedId);
  const firstOut = selected?.status === "done" ? selected.outputs[0] : undefined;
  const ready =
    !submitting && !uploading && !short && (tool.prompt !== "required" || params.prompt) && (!tool.image || imageUrl);

  return (
    <div className="wrap py-6 sm:py-10">
      <h1 className="display text-5xl mb-5">Studio</h1>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] items-start">
      <form onSubmit={generate} className="flex flex-col gap-5 order-2 lg:order-1">
        <VerifyNotice onlyIfCreditsWait />
        {demo ? (
          <p className="notice">Demo mode: results are placeholder art. No model key is connected.</p>
        ) : null}

        <div>
          <label htmlFor="tool" className="label">
            Tool
          </label>
          <select id="tool" className="field" value={tool.id} onChange={(e) => switchTool(e.target.value)}>
            {tools.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <p className="hint mt-1">
            {tool.gives}. You get {tool.gets.toLowerCase()}.
          </p>
        </div>

        {tool.models.length > 1 ? (
          <div>
            <label htmlFor="model" className="label">
              Model
            </label>
            <select id="model" className="field" value={model.id} onChange={(e) => setModelId(e.target.value)}>
              {tool.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}: {m.blurb}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="hint">
            Model: <span className="text-ink font-medium">{model.name}</span>, {model.blurb.toLowerCase()}
          </p>
        )}

        {tool.image ? (
          <div>
            <span className="label">Image</span>
            <div className="flex items-center gap-3">
              {imagePreview ? (
                <span className="frame w-20 h-20 flex-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Your input image" />
                </span>
              ) : null}
              <label className="btn cursor-pointer">
                {uploading ? "Uploading…" : imagePreview ? "Replace image" : "Upload image"}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
                />
              </label>
            </div>
            <p className="hint mt-1">JPEG, PNG or WebP, up to 8 MB.</p>
          </div>
        ) : null}

        {tool.prompt !== "none" ? (
          <div>
            <label htmlFor="prompt" className="label">
              Prompt{tool.prompt === "optional" ? " (optional)" : ""}
            </label>
            <textarea
              id="prompt"
              className="field"
              rows={4}
              maxLength={2000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                tool.id === "edit-image" ? "Make the background a foggy pine forest" : "Describe the shot"
              }
            />
          </div>
        ) : null}

        {tool.motion ? (
          <div>
            <label htmlFor="motion" className="label">
              Camera move
            </label>
            <select id="motion" className="field" value={motion} onChange={(e) => setMotion(e.target.value)}>
              {motions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {model.aspects ? (
          <Chips label="Aspect" options={model.aspects} value={params.aspect} onChange={setAspect} />
        ) : null}
        {model.durations ? (
          <Chips
            label="Duration"
            options={[...model.durations].sort((a, b) => a - b)}
            value={params.duration}
            onChange={setDuration}
            format={(d) => `${d} s`}
          />
        ) : null}
        {model.resolutions ? (
          <Chips label="Resolution" options={model.resolutions} value={params.resolution} onChange={setResolution} />
        ) : null}
        {model.scales ? (
          <Chips label="Scale" options={model.scales} value={params.scale} onChange={setScale} format={(s) => `${s}x`} />
        ) : null}
        {model.maxCount && model.maxCount > 1 ? (
          <Chips
            label="How many"
            options={Array.from({ length: model.maxCount }, (_, i) => i + 1)}
            value={params.count}
            onChange={setCount}
          />
        ) : null}
        {model.audio ? (
          <label className="flex items-center gap-3 min-h-11 cursor-pointer">
            <input type="checkbox" className="w-5 h-5 accent-chroma" checked={audio} onChange={(e) => setAudio(e.target.checked)} />
            <span>Add sound</span>
          </label>
        ) : null}

        {error ? (
          <p className="notice notice-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-[clamp(1rem,4vw,2.5rem)] px-[clamp(1rem,4vw,2.5rem)] py-3 bg-cyc border-t border-line lg:static lg:m-0 lg:p-0 lg:border-0">
          <button type="submit" className="btn btn-primary w-full" disabled={!ready}>
            {submitting ? "Sending…" : owner ? "Generate" : `Generate, ${credits(cost)}`}
          </button>
          <p className="hint mt-2 num">
            {owner
              ? `Owner: no charge (list price ${credits(cost)}).`
              : short
                ? <>You have {credits(user?.credits ?? 0)}. <Link href="/pricing" className="link">Buy more</Link></>
                : `You have ${credits(user?.credits ?? 0)}.`}
          </p>
        </div>
      </form>

      <section className="order-1 lg:order-2 lg:sticky lg:top-6" aria-label="Monitor">
        <div className="monitor on-slate">
          <div className="monitor-bar">
            {selected && pending(selected) ? (
              <span className={`tally ${selected.status === "queued" ? "tally-waiting" : ""}`} aria-hidden />
            ) : null}
            <span className="font-semibold num">{selected ? `Take ${selected.take}` : "No takes yet"}</span>
            {selected ? <span className="text-on-slate-soft truncate">{toolName(selected.toolId)}</span> : null}
            <span className="ml-auto text-on-slate-soft" aria-live="polite">
              {selected
                ? selected.status === "queued"
                  ? "Waiting"
                  : selected.status === "running"
                    ? "Generating"
                    : selected.status === "failed"
                      ? selected.refunded
                        ? "Failed, refunded"
                        : "Failed"
                      : ""
                : ""}
            </span>
          </div>
          <div className={`monitor-stage ${firstOut ? "monitor-stage-filled" : ""}`}>
            {firstOut ? (
              <div className={`grid gap-1 w-full ${selected!.outputs.length > 1 ? "grid-cols-2" : ""}`}>
                {selected!.outputs.map((o, i) => (
                  <a key={o.url} href={o.url} target="_blank" rel="noreferrer" className="grid place-items-center">
                    <Media output={o} alt={`Take ${selected!.take}, result ${i + 1}`} controls />
                  </a>
                ))}
              </div>
            ) : selected?.status === "failed" ? (
              <p className="p-6 text-on-slate-soft max-w-sm text-center">{selected.error}</p>
            ) : selected ? (
              <p className="p-6 text-on-slate-soft">Rolling…</p>
            ) : (
              <p className="p-6 text-on-slate-soft max-w-xs text-center">Results play here.</p>
            )}
          </div>
          {firstOut && firstOut.type === "image" ? (
            <div className="flex flex-wrap gap-2 p-3 border-t border-slate-line">
              {[
                ["image-to-video", "Animate"],
                ["upscale", "Upscale"],
                ["edit-image", "Edit"],
                ["remove-background", "Remove background"],
              ].map(([id, label]) => (
                <button key={id} type="button" className="btn btn-small" onClick={() => switchTool(id, firstOut)}>
                  {label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {takes.length ? (
          <ol className="flex gap-2 overflow-x-auto mt-3 pb-1" aria-label="Recent takes">
            {takes.map((g) => (
              <li key={g.id} className="flex-none">
                <button
                  type="button"
                  onClick={() => setSelectedId(g.id)}
                  aria-pressed={g.id === selectedId}
                  aria-label={`Take ${g.take}, ${toolName(g.toolId)}, ${g.status}`}
                  className={`frame relative w-20 h-14 outline-offset-2 ${g.id === selectedId ? "outline-2 outline-chroma" : ""}`}
                >
                  {g.status === "done" && g.outputs[0] ? (
                    <Media output={g.outputs[0]} alt="" thumb />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-xs text-on-slate-soft">
                      {pending(g) ? <span className="tally" /> : "Failed"}
                    </span>
                  )}
                  <span className="tile-chip">
                    {g.take}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        ) : null}
      </section>
      </div>
    </div>
  );
}

export function Studio() {
  return (
    <Gate what="the studio">
      <StudioInner />
    </Gate>
  );
}
