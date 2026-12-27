"use client";

import { useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { MemoryLikeStateView } from "../types";
import { nextMemoryLikeBloom, type MemoryLikeBloom } from "../utils/memory-like-bloom";
import { requestSetMemoryLike } from "../utils/request-set-memory-like";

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
  const [error, setError] = useState<string | null>(null);

  async function performToggle(): Promise<void> {
    setPending(true);
    setError(null);
    const envelope = await requestSetMemoryLike({
      familyId,
      memoryId,
      liked: likes.likedByViewer,
    });
    setPending(false);
    if (!envelope.ok) {
      setError(formatApiErrorNotice(envelope.error));
      return;
    }
    setLikes(envelope.data);
    setBloom((previous) => nextMemoryLikeBloom(previous, envelope.data.likedByViewer));
  }

  function toggleLike(): void {
    if (!canToggle || pending) return;
    void performToggle();
  }

  return { likes, bloom, pending, error, toggleLike };
}
