"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { tools } from "@/lib/catalog";
import { useSession } from "./session";

// Landing-page prompt: picks a tool and hands the prompt to the studio.
const starters = tools.filter((t) => t.prompt === "required" && !t.image);

export function PromptBox() {
  const { user } = useSession();
  const router = useRouter();
  const [tool, setTool] = useState(starters[0].id);
  const [prompt, setPrompt] = useState("");

  function go(e: React.FormEvent) {
    e.preventDefault();
    const studio = `/studio?${new URLSearchParams({ tool, prompt: prompt.trim() })}`;
    router.push(user ? studio : `/signup?${new URLSearchParams({ next: studio })}`);
  }

  return (
    <form onSubmit={go} className="panel p-3 sm:p-4 max-w-2xl">
      <div className="flex gap-2 mb-3" role="group" aria-label="What to make">
        {starters.map((t) => (
          <button
            key={t.id}
            type="button"
            className="chip"
            aria-pressed={tool === t.id}
            onClick={() => setTool(t.id)}
          >
            {t.kind === "image" ? "Image" : "Video"}
          </button>
        ))}
      </div>
      <label htmlFor="hero-prompt" className="sr-only">
        Describe the shot
      </label>
      <textarea
        id="hero-prompt"
        className="field"
        rows={3}
        maxLength={2000}
        placeholder="A ceramic mug on a wet slate counter, morning light through steam"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-3 mt-3">
        <button type="submit" className="btn btn-primary" disabled={!prompt.trim()}>
          Generate
        </button>
        <span className="hint">{user ? "Opens in the studio." : "Free credits when you sign up."}</span>
      </div>
    </form>
  );
}
