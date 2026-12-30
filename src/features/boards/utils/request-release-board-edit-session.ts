import { withCsrfHeader } from "@/lib/api/csrf";

/** Best-effort release; safe to call on cancel/pagehide/unmount (keepalive). */
export async function requestReleaseBoardEditSession(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  editSessionId: string;
  clientInstanceId: string;
}): Promise<void> {
  try {
    await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}/edit-session`,
      {
        method: "DELETE",
        headers: withCsrfHeader({
          accept: "application/json",
          "content-type": "application/json",
        }),
        credentials: "same-origin",
        cache: "no-store",
        keepalive: true,
        body: JSON.stringify({
          editSessionId: params.editSessionId,
          clientInstanceId: params.clientInstanceId,
        }),
      },
    );
  } catch {
    // Release is best-effort; the server lease expires automatically.
  }
}
