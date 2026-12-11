"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Gate } from "@/components/Gate";
import { Media } from "@/components/Media";
import { findTool } from "@/lib/catalog";
import { api, message } from "@/lib/client";
import type { PublicGeneration } from "@/lib/generations";

type Filter = "all" | "image" | "video";
const PAGE = 24;

function GalleryInner() {
  const [items, setItems] = useState<PublicGeneration[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<PublicGeneration>();
  const [confirming, setConfirming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  // Counts requests so a slow answer for an old filter can't overwrite a newer one.
  const request = useRef(0);

  const fetchPage = useCallback((kind: Filter, before?: string) => {
    const id = ++request.current;
    const q = new URLSearchParams({ limit: String(PAGE) });
    if (before) q.set("before", before);
    if (kind !== "all") q.set("kind", kind);
    api<{ generations: PublicGeneration[]; more: boolean }>(`/api/generations?${q}`)
      .then((r) => {
        if (id !== request.current) return;
        setItems((list) => (before ? [...list, ...r.generations] : r.generations));
        setMore(r.more);
      })
      .catch((e) => {
        if (id === request.current) setError(message(e));
      })
      .finally(() => {
        if (id === request.current) setLoading(false);
      });
  }, []);

  function loadMore() {
    setLoading(true);
    setError(undefined);
    fetchPage(filter, items.at(-1)?.createdAt);
  }

  function pick(f: Filter) {
    if (f === filter) return;
    setFilter(f);
    setItems([]);
    setMore(false);
    setLoading(true);
    setError(undefined);
    fetchPage(f);
  }

  useEffect(() => {
    fetchPage("all");
  }, [fetchPage]);

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  function show(g: PublicGeneration | undefined) {
    setConfirming(false);
    setOpen(g);
  }

  async function remove(g: PublicGeneration) {
    try {
      await api(`/api/generations/${g.id}`, { method: "DELETE" });
      setItems((list) => list.filter((x) => x.id !== g.id));
      show(undefined);
    } catch (e) {
      setError(message(e));
    }
  }

  const done = items.filter((g) => g.status === "done" && g.outputs.length);
  const shown = filter === "all" ? done : done.filter((g) => g.kind === filter);
  const emptyText =
    filter === "all" ? "Nothing here yet. Finished takes show up here." : `No ${filter}s yet.`;

  return (
    <div className="wrap py-6 sm:py-10">
      <div className="flex flex-wrap items-end gap-4 mb-6">
        <h1 className="display text-5xl">Gallery</h1>
        <div className="flex gap-2 ml-auto" role="group" aria-label="Show">
          {(["all", "image", "video"] as const).map((f) => (
            <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => pick(f)}>
              {f === "all" ? "All" : f === "image" ? "Images" : "Videos"}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="notice notice-error mb-6" role="alert">
          {error}
        </p>
      ) : null}

      {shown.length ? (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {shown.map((g) => (
            <li key={g.id}>
              <button
                type="button"
                className="frame relative w-full aspect-square"
                onClick={() => show(g)}
                aria-label={`Open take ${g.take}, ${findTool(g.toolId)?.name ?? g.toolId}`}
              >
                <Media output={g.outputs[0]} alt="" thumb />
                <span className="tile-chip">
                  {g.take}
                  {g.kind === "video" ? " · video" : ""}
                  {g.outputs.length > 1 ? ` · ${g.outputs.length}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : loading ? (
        <p className="hint">Loading…</p>
      ) : (
        <div className="panel p-6 max-w-lg">
          <p className="mb-4">{emptyText}</p>
          <Link href="/studio" className="btn btn-primary">
            Open the studio
          </Link>
        </div>
      )}

      {more ? (
        <button type="button" className="btn mt-6" disabled={loading} onClick={loadMore}>
          {loading ? "Loading…" : "Load more"}
        </button>
      ) : null}

      <dialog
        ref={dialog}
        onClose={() => show(undefined)}
        className="monitor on-slate m-auto w-[min(100vw-1rem,64rem)] max-h-[calc(100dvh-1rem)] backdrop:bg-black/70 p-0"
      >
        {open ? (
          <>
            <div className="monitor-bar">
              <span className="font-semibold num">Take {open.take}</span>
              <span className="text-on-slate-soft truncate">{findTool(open.toolId)?.name}</span>
              <button type="button" className="btn btn-small ml-auto" onClick={() => show(undefined)}>
                Close
              </button>
            </div>
            <div className="monitor-stage monitor-stage-filled">
              <div className={`grid gap-1 w-full ${open.outputs.length > 1 ? "grid-cols-2" : ""}`}>
                {open.outputs.map((o, i) => (
                  <div key={o.url} className="grid place-items-center">
                    <Media output={o} alt={`Take ${open.take}, result ${i + 1}`} controls />
                  </div>
                ))}
              </div>
            </div>
            {open.params.prompt ? <p className="px-4 pt-3 text-sm text-on-slate-soft">{open.params.prompt}</p> : null}
            <div className="flex flex-wrap gap-2 p-3">
              {open.outputs.map((o, i) => (
                <a key={o.url} href={o.url} download target="_blank" rel="noreferrer" className="btn btn-small">
                  Download{open.outputs.length > 1 ? ` ${i + 1}` : ""}
                </a>
              ))}
              {confirming ? (
                <>
                  <button type="button" className="btn btn-small ml-auto !border-tally" onClick={() => remove(open)}>
                    Delete for good
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => setConfirming(false)}>
                    Keep
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-small ml-auto" onClick={() => setConfirming(true)}>
                  Delete
                </button>
              )}
            </div>
          </>
        ) : null}
      </dialog>
    </div>
  );
}

export function Gallery() {
  return (
    <Gate what="the gallery">
      <GalleryInner />
    </Gate>
  );
}
