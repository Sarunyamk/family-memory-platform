import type { MediaUploadContextAuthorizer } from "./media-uploads";
import { authorizeMemberMediaUploadContext } from "@/server/members/member-media-eligibility";
import { authorizeMemoryDraftMediaUploadContext } from "@/server/memories/memory-media-uploads";

/**
 * Combined upload-context authorizer for generic lifecycle routes. Member
 * profile uploads keep their existing rules; memory draft uploads require
 * current draft edit permission. Other contexts keep their legacy no-op until
 * their owning modules are implemented.
 */
export const authorizeMediaUploadContext: MediaUploadContextAuthorizer = async (params) => {
  if (params.contextType === "member") {
    await authorizeMemberMediaUploadContext(params);
    return;
  }
  if (params.contextType === "memory_draft") {
    await authorizeMemoryDraftMediaUploadContext(params);
  }
};
