export type MediaAccessVariant = "primary" | "thumbnail" | "preview" | "poster" | "download";

export type MediaAccessUrlData = {
  url: string;
  expiresAt: string;
};

export type MediaUploadAuthorizationData = {
  uploadId: string;
  status: "uploading";
  purpose: "profile_portrait" | "profile_card_image";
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
