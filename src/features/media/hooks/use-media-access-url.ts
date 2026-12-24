"use client";

import { useEffect, useState } from "react";
import type { MediaAccessVariant } from "../types";
import { loadMediaAccessUrl } from "../utils/media-access-cache";

type AccessState = {
  key: string;
  status: "loading" | "ready" | "error";
  url: string | null;
};

export type UseMediaAccessUrlResult = {
  url: string | null;
  loading: boolean;
  failed: boolean;
};

/** Resolves a short-lived signed URL for a media variant on the client. */
export function useMediaAccessUrl(params: {
  familyId: string;
  mediaId: string | null;
  variant: MediaAccessVariant;
}): UseMediaAccessUrlResult {
  const { familyId, mediaId, variant } = params;
  const key = mediaId ? `${familyId}:${mediaId}:${variant}` : "";
  const [state, setState] = useState<AccessState>({ key: "", status: "loading", url: null });

  useEffect(() => {
    if (!mediaId) return;
    let active = true;
    void loadMediaAccessUrl({ familyId, mediaId, variant }).then((url) => {
      if (!active) return;
      setState({ key, status: url ? "ready" : "error", url });
    });
    return () => {
      active = false;
    };
  }, [familyId, key, mediaId, variant]);

  if (!mediaId) return { url: null, loading: false, failed: true };
  if (state.key !== key) return { url: null, loading: true, failed: false };
  return {
    url: state.status === "ready" ? state.url : null,
    loading: state.status === "loading",
    failed: state.status === "error",
  };
}
