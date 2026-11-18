/* eslint-disable @next/next/no-img-element */
import type { Output } from "@/lib/store/types";

/** Shows one output. Demo-mode "video" is an animated SVG, so it renders as an image. */
export function Media({
  output,
  alt,
  controls = false,
  className,
}: {
  output: Output;
  alt: string;
  controls?: boolean;
  className?: string;
}) {
  const svg = output.demo || output.url.startsWith("/api/demo-art");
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
  return <img src={output.url} alt={alt} className={className} loading="lazy" />;
}
