// Small fetch helper for the browser.

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; form?: FormData } = {},
): Promise<T> {
  const res = await fetch(path, {
    method: init.method ?? (init.body !== undefined || init.form ? "POST" : "GET"),
    headers: init.body !== undefined ? { "content-type": "application/json" } : undefined,
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error ?? "Something went wrong. Try again.", res.status);
  }
  return data as T;
}

export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Try again.";

/** Shrinks a photo in the browser so uploads stay small and fast on phones. */
export async function shrinkImage(file: File, maxSide = 2048): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 3 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    return blob ? new File([blob], "frame.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

/**
 * A prompt too long for a URL is handed to the studio through sessionStorage
 * under this key; the studio URL then carries draft=1 instead of prompt=.
 */
export const DRAFT_KEY = "studio-draft-prompt";

export const formatCredits = (n: number) => n.toLocaleString("en-US");
