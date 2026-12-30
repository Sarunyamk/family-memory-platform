import { boardRoomAvatarUrlSchema } from "@/domain/schemas/board-realtime";

/** Returns a safe avatar URL from the Better Auth user image field, or null. */
export function boardActorAvatarUrl(image: string | null | undefined): string | null {
  if (!image) return null;
  const parsed = boardRoomAvatarUrlSchema.safeParse(image);
  return parsed.success ? parsed.data : null;
}
