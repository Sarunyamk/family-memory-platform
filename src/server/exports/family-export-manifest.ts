import type { FamilyExportMedia, FamilyExportSnapshot } from "./family-export-snapshot";
import { resolveMediaFileExtension } from "./me-export-manifest";

export type IncludedFamilyExportMedia = {
  media: FamilyExportMedia;
  filePath: string;
};

export function resolveFamilyMediaFilePath(
  media: Pick<FamilyExportMedia, "mediaId" | "mimeType">,
): string {
  return `media/${media.mediaId}.${resolveMediaFileExtension(media.mimeType)}`;
}

export type FamilyExportManifest = {
  manifestVersion: 1;
  export: {
    exportId: string;
    kind: "family";
    format: "zip";
    scope: "family_current_rights";
    familyId: string;
    generatedAt: string;
    expiresAt: string;
    included: string[];
  };
  family: FamilyExportSnapshot["family"];
  exportedBy: FamilyExportSnapshot["exportedBy"];
  members: FamilyExportSnapshot["members"];
  relationships: FamilyExportSnapshot["relationships"];
  memories: FamilyExportSnapshot["memories"];
  boards: FamilyExportSnapshot["boards"];
  media: Array<Omit<FamilyExportMedia, "storageKey"> & { filePath: string }>;
  notes: string[];
};

/** Builds the Family export manifest without storage keys or auth secrets. */
export function buildFamilyExportManifest(params: {
  exportId: string;
  familyId: string;
  generatedAt: string;
  expiresAt: string;
  snapshot: FamilyExportSnapshot;
  includedMedia: readonly IncludedFamilyExportMedia[];
}): FamilyExportManifest {
  return {
    manifestVersion: 1,
    export: {
      exportId: params.exportId,
      kind: "family",
      format: "zip",
      scope: "family_current_rights",
      familyId: params.familyId,
      generatedAt: params.generatedAt,
      expiresAt: params.expiresAt,
      included: ["family", "members", "relationships", "visibleMemories", "boards", "mediaFiles"],
    },
    family: params.snapshot.family,
    exportedBy: params.snapshot.exportedBy,
    members: params.snapshot.members,
    relationships: params.snapshot.relationships,
    memories: params.snapshot.memories,
    boards: params.snapshot.boards,
    media: params.includedMedia.map(({ media, filePath }) => ({
      mediaId: media.mediaId,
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
      "Content is filtered to what the requesting Family Owner / Super Admin could view at generation time; group-audience content is never bypassed.",
      "Only retained web-primary media files that are ready, visible, and not under consent hold are included.",
      "Auth credentials, sessions, recovery codes, private drafts, and media files that are hidden or under consent hold are excluded.",
      "Files downloaded outside the platform cannot be recalled by the platform.",
    ],
  };
}
