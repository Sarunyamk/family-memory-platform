"use client";

import { VerifiedNotice } from "@/components/motion/verified-notice";

/** Animated success checkmark shown only after the server confirms the root. */
export function TreeSavedNotice({ message }: { message: string }) {
  return <VerifiedNotice message={message} />;
}
