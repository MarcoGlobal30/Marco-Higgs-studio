/* eslint-disable @next/next/no-img-element */
import type { Output } from "@/lib/store/types";

/** Shows one output. Demo-mode "video" is an animated SVG, so it renders as an image. */
export function Media({
  output,
  alt,
  controls = false,
  thumb = false,
  className,
}: {
  output: Output;
  alt: string;
  controls?: boolean;
  /** Small preview: demo art is requested without its caption strip. */
  thumb?: boolean;
  className?: string;
}) {
  const svg = output.demo || output.url.startsWith("/api/demo-art");
  const src = thumb && svg ? output.url.replace(/([?&])label=1(&|$)/, (_, a, b) => (b ? a : "")) : output.url;
  if (output.type === "video" && !svg) {
    return (
      <video
        src={output.url}
        className={className}
        controls={controls}
        autoPlay={controls}
        muted={!controls}
        loop
        playsInline
        preload="metadata"
        aria-label={alt}
      />
    );
  }
  return <img src={src} alt={alt} className={className} loading="lazy" />;
}
