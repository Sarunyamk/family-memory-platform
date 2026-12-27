import type { MemoryLifecycleAction } from "../constants/memories-content";

export type MemoryFoundNoticeInput = {
  noticeMessage: string | null;
  noticeAction: MemoryLifecycleAction | null;
};

/**
 * The celebratory `memoryFound` mascot only appears beside the lifecycle
 * notice after a publish request was confirmed by the server.
 */
export function shouldShowMemoryFoundMascot({
  noticeMessage,
  noticeAction,
}: MemoryFoundNoticeInput): boolean {
  return noticeMessage !== null && noticeAction === "publish";
}
