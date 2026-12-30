import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardTheme, BoardView } from "../types";

export function requestCreateBoard(params: {
  familyId: string;
  input: { name: string; description: string | null; theme: BoardTheme };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardView>> {
  return sendJsonEnvelope<BoardView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
