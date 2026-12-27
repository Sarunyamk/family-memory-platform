"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { useMediaAccessUrl } from "../hooks/use-media-access-url";
import type { MediaAccessVariant } from "../types";

export type MediaImageProps = {
  familyId: string;
  mediaId: string | null;
  variant?: MediaAccessVariant;
  alt: string;
  className?: string;
  fallback: ReactNode;
  loading?: "lazy" | "eager";
};

/**
 * Renders a privately stored media variant through a short-lived signed URL,
 * keeping the caller-provided fallback mounted underneath while the signed
 * image loads and fades/scales into place (opacity/transform only, no blur).
 * Falls back permanently when the media is unavailable or fails to decode.
 * `next/image` is used with `unoptimized` + `fill` so the signed URL is fetched
 * directly (never proxied/cached by the Next optimizer) and fills its
 * positioned container without affecting layout.
 */
export function MediaImage({
  familyId,
  mediaId,
  variant = "thumbnail",
  alt,
  className,
  fallback,
  loading = "lazy",
}: MediaImageProps) {
  const { url, failed } = useMediaAccessUrl({ familyId, mediaId, variant });
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const [settledUrl, setSettledUrl] = useState<string | null>(null);
  const showImage = Boolean(url) && !failed && brokenUrl !== url;
  const settled = showImage && settledUrl === url;

  function handleLoad(): void {
    const loadedUrl = url;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setSettledUrl(loadedUrl));
    });
  }

  return (
    <>
      <span
        className="our-media-fallback"
        data-media-fallback="true"
        aria-hidden={showImage ? "true" : undefined}
      >
        {fallback}
      </span>
      {showImage && url ? (
        <Image
          src={url}
          alt={alt}
          fill
          unoptimized
          className={joinClassNames(
            className,
            "our-media-image",
            settled && "our-media-image--settled",
          )}
          loading={loading}
          onLoad={handleLoad}
          onError={() => setBrokenUrl(url)}
        />
      ) : null}
    </>
  );
}
