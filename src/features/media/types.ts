import type { MediaPurpose } from "@/domain/constants/media";

export type MediaAccessVariant = "primary" | "thumbnail" | "preview" | "poster" | "download";

export type MediaAccessUrlData = {
  url: string;
  expiresAt: string;
};

export type MediaUploadAuthorizationData = {
  uploadId: string;
  status: "uploading";
  purpose: MediaPurpose;
  uploadAuthorization: {
    url: string;
    method: "PUT";
    headers: Record<string, string>;
    expiresAt: string;
  };
  limits: {
    maxInputBytes: number;
    imageInputMaxBytes: number;
    videoInputMaxBytes: number;
    videoMaxDurationSeconds: number;
    imagePrimaryMaxDimension: number;
    imagePrimaryMaxBytes: number;
  };
};

export type MediaUploadCompleteData = {
  mediaId: string;
  status: "ready";
  type: "image" | "video";
  purpose: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  durationSeconds: number | null;
  bytes: number;
  variants: Array<{
    kind: "primary" | "thumbnail" | "preview" | "poster";
    mimeType: string;
    width: number | null;
    height: number | null;
    bytes: number;
  }>;
};

export type MediaUploadDuplicateCandidate = {
  mediaId: string;
  purpose: string;
  width: number | null;
  height: number | null;
  sourceMetadata: {
    name: string | null;
    photoDate: string | null;
  };
};

export type MediaUploadDuplicateRequiredData = {
  status: "duplicate_choice_required";
  uploadId: string;
  purpose: string;
  duplicateCandidates: MediaUploadDuplicateCandidate[];
};

export type MediaUploadCompleteResult = MediaUploadCompleteData | MediaUploadDuplicateRequiredData;

export type MediaUploadDuplicateChoiceUseExistingData = {
  choice: "use_existing";
  status: "ready";
  mediaId: string;
  type: "image" | "video";
  purpose: string;
  mimeType: string;
  width: number | null;
  height: number | null;
};

export type MediaUploadDuplicateChoiceUploadNewData = MediaUploadCompleteData & {
  choice: "upload_new";
};

export type MediaUploadDuplicateChoiceResult =
  MediaUploadDuplicateChoiceUseExistingData | MediaUploadDuplicateChoiceUploadNewData;

export type MediaLibraryStatusFilter = "visible" | "hidden";

export type MediaSourceMetadataView = {
  name: string | null;
  photoDate: string | null;
  tagMemberIds: string[];
};

export type MediaLibraryItemView = {
  mediaId: string;
  type: "image" | "video";
  mimeType: string;
  width: number | null;
  height: number | null;
  purpose: string;
  visibility: "visible" | "hidden";
  hiddenAt: string | null;
  consentHold: boolean;
  revision: number;
  sourceMetadata: MediaSourceMetadataView;
  uploadedByMe: boolean;
  canEditMetadata: boolean;
  canManageVisibility: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MediaLibraryDetailView = MediaLibraryItemView & {
  impact: {
    visibleReferenceCount: number;
  };
};

export type MediaLibraryPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type MediaLibraryListData = {
  items: MediaLibraryItemView[];
  pageInfo: MediaLibraryPageInfo;
};

export type MediaLibraryMemberOption = {
  memberId: string;
  nickname: string;
};
