import { withCsrfHeader } from "@/lib/api/csrf";

/** Best-effort cancel for an initiated upload that failed before completion. */
export async function cancelMediaUpload(params: {
  familyId: string;
  uploadId: string;
}): Promise<void> {
  try {
    await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/media-uploads/${encodeURIComponent(params.uploadId)}`,
      {
        method: "DELETE",
        headers: withCsrfHeader({ accept: "application/json" }),
        credentials: "same-origin",
        cache: "no-store",
      },
    );
  } catch {
    // Best-effort cleanup; the upload expiry sweeper handles leftovers later.
  }
}
