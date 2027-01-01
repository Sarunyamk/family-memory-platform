import type { UserExportMedia, UserExportSnapshot } from "./me-export-snapshot";

const MEDIA_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

export function resolveMediaFileExtension(mimeType: string): string {
  return MEDIA_EXTENSIONS[mimeType.trim().toLowerCase()] ?? "bin";
}

export type IncludedExportMedia = {
  media: UserExportMedia;
  filePath: string;
};

export type UserExportManifest = {
  manifestVersion: 1;
  export: {
    exportId: string;
    kind: "user";
    format: "zip";
    scope: "user_self";
    generatedAt: string;
    expiresAt: string;
    included: string[];
  };
  account: UserExportSnapshot["account"];
  ownedMembers: UserExportSnapshot["ownedMembers"];
  memories: UserExportSnapshot["memories"];
  boards: UserExportSnapshot["boards"];
  media: Array<Omit<UserExportMedia, "storageKey"> & { filePath: string }>;
  notes: string[];
};

/** Builds the export manifest without internal storage keys or auth secrets. */
export function buildUserExportManifest(params: {
  exportId: string;
  generatedAt: string;
  expiresAt: string;
  snapshot: UserExportSnapshot;
  includedMedia: readonly IncludedExportMedia[];
}): UserExportManifest {
  return {
    manifestVersion: 1,
    export: {
      exportId: params.exportId,
      kind: "user",
      format: "zip",
      scope: "user_self",
      generatedAt: params.generatedAt,
      expiresAt: params.expiresAt,
      included: ["account", "ownedProfiles", "memories", "boards", "mediaFiles"],
    },
    account: params.snapshot.account,
    ownedMembers: params.snapshot.ownedMembers,
    memories: params.snapshot.memories,
    boards: params.snapshot.boards,
    media: params.includedMedia.map(({ media, filePath }) => ({
      mediaId: media.mediaId,
      familyId: media.familyId,
      type: media.type,
      purpose: media.purpose,
      mimeType: media.mimeType,
      primaryBytes: media.primaryBytes,
      width: media.width,
      height: media.height,
      durationSeconds: media.durationSeconds,
      createdAt: media.createdAt,
      updatedAt: media.updatedAt,
      filePath,
    })),
    notes: [
      "Media files are retained web-primary files only; hidden, consent-held, non-ready, or missing files are excluded.",
      "Auth credentials, sessions, recovery codes, and other users' private content are not included.",
      "Files downloaded outside the platform cannot be recalled by the platform.",
    ],
  };
}
