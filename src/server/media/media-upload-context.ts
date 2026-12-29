import type { MediaUploadContextAuthorizer } from "./media-uploads";
import { authorizeBoardMediaUploadContext } from "@/server/boards/board-media-uploads";
import { authorizeMemberMediaUploadContext } from "@/server/members/member-media-eligibility";
import { authorizeMemoryDraftMediaUploadContext } from "@/server/memories/memory-media-uploads";

/**
 * Combined upload-context authorizer for generic lifecycle routes. Board
 * uploads require an active Board and any active Family member; Member profile
 * uploads keep their rules; memory draft uploads require current draft edit
 * permission. Capsule content uploads remain a no-op until their module lands.
 */
export const authorizeMediaUploadContext: MediaUploadContextAuthorizer = async (params) => {
  if (params.contextType === "board") {
    await authorizeBoardMediaUploadContext(params);
    return;
  }
  if (params.contextType === "member") {
    await authorizeMemberMediaUploadContext(params);
    return;
  }
  if (params.contextType === "memory_draft") {
    await authorizeMemoryDraftMediaUploadContext(params);
  }
};
