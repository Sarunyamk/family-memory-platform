import type { User } from "@/generated/prisma/client";

/** Stable display name for board edit sessions, tickets, and realtime presence. */
export function boardActorDisplayName(actor: Pick<User, "username" | "displayUsername">): string {
  return actor.username ?? actor.displayUsername ?? "ผู้ใช้";
}
