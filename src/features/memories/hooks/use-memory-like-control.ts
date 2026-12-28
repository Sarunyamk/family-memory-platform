"use client";

import { useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { MemoryLikeStateView } from "../types";
import { nextMemoryLikeBloom, type MemoryLikeBloom } from "../utils/memory-like-bloom";
import { requestSetMemoryLike } from "../utils/request-set-memory-like";

export type MemoryLikeToggleSource = "section" | "closing";

type MemoryLikeToggleError = {
  source: MemoryLikeToggleSource;
  message: string;
};

export function useMemoryLikeControl(params: {
  familyId: string;
  memoryId: string;
  initialLikes: MemoryLikeStateView;
  canToggle: boolean;
}) {
  const { familyId, memoryId, initialLikes, canToggle } = params;
  const [likes, setLikes] = useState<MemoryLikeStateView>(initialLikes);
  const [bloom, setBloom] = useState<MemoryLikeBloom | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<MemoryLikeToggleError | null>(null);
  const pendingRef = useRef(false);

  async function performToggle(source: MemoryLikeToggleSource): Promise<void> {
    setPending(true);
    setError(null);
    const envelope = await requestSetMemoryLike({
      familyId,
      memoryId,
      liked: likes.likedByViewer,
    });
    pendingRef.current = false;
    setPending(false);
    if (!envelope.ok) {
      setError({ source, message: formatApiErrorNotice(envelope.error) });
      return;
    }
    setLikes(envelope.data);
    setBloom((previous) => nextMemoryLikeBloom(previous, envelope.data.likedByViewer));
  }

  function toggleLike(source: MemoryLikeToggleSource = "section"): void {
    if (!canToggle || pendingRef.current) return;
    pendingRef.current = true;
    void performToggle(source);
  }

  return {
    likes,
    bloom,
    pending,
    canToggle,
    sectionError: error?.source === "section" ? error.message : null,
    closingError: error?.source === "closing" ? error.message : null,
    toggleLike,
  };
}
