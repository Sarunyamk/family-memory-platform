"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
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
 * falling back to caller-provided placeholder content while loading, when the
 * media is unavailable, or if the image fails to decode. `next/image` is used
 * with `unoptimized` + `fill` so the signed URL is fetched directly (never
 * proxied/cached by the Next optimizer) and fills its positioned container.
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
  const showImage = Boolean(url) && !failed && brokenUrl !== url;

  return showImage && url ? (
    <Image
      src={url}
      alt={alt}
      fill
      unoptimized
      className={className}
      loading={loading}
      onError={() => setBrokenUrl(url)}
    />
  ) : (
    <>{fallback}</>
  );
}
