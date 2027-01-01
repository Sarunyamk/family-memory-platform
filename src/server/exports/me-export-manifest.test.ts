import { describe, expect, it } from "vitest";
import { buildUserExportManifest, resolveMediaFileExtension } from "./me-export-manifest";
import type { UserExportSnapshot } from "./me-export-snapshot";

const SNAPSHOT: UserExportSnapshot = {
  account: {
    userId: "11111111-1111-4111-8111-111111111111",
    username: "somchai",
    displayUsername: "Somchai",
    name: "สมชาย",
    email: "somchai@example.invalid",
    status: "active",
    platformRole: null,
    accountRevision: 1,
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
  },
  ownedMembers: [],
  memories: [],
  boards: [],
  media: [
    {
      mediaId: "22222222-2222-4222-8222-222222222222",
      familyId: "33333333-3333-4333-8333-333333333333",
      type: "image",
      purpose: "memory_scene_image",
      mimeType: "image/jpeg",
      primaryBytes: 3,
      width: 10,
      height: 10,
      durationSeconds: null,
      createdAt: "2027-01-01T00:00:00.000Z",
      updatedAt: "2027-01-01T00:00:00.000Z",
      storageKey: "media/family/media/primary.jpg",
    },
  ],
};

describe("buildUserExportManifest", () => {
  it("includes account/content metadata and media file paths without internal storage keys", () => {
    const manifest = buildUserExportManifest({
      exportId: "44444444-4444-4444-8444-444444444444",
      generatedAt: "2027-01-02T00:00:00.000Z",
      expiresAt: "2027-01-09T00:00:00.000Z",
      snapshot: SNAPSHOT,
      includedMedia: [
        {
          media: SNAPSHOT.media[0]!,
          filePath: "media/22222222-2222-4222-8222-222222222222.jpg",
        },
      ],
    });
    expect(manifest.export).toMatchObject({
      exportId: "44444444-4444-4444-8444-444444444444",
      kind: "user",
      format: "zip",
      scope: "user_self",
    });
    expect(manifest.media).toEqual([
      {
        mediaId: "22222222-2222-4222-8222-222222222222",
        familyId: "33333333-3333-4333-8333-333333333333",
        type: "image",
        purpose: "memory_scene_image",
        mimeType: "image/jpeg",
        primaryBytes: 3,
        width: 10,
        height: 10,
        durationSeconds: null,
        createdAt: "2027-01-01T00:00:00.000Z",
        updatedAt: "2027-01-01T00:00:00.000Z",
        filePath: "media/22222222-2222-4222-8222-222222222222.jpg",
      },
    ]);
    const serialized = JSON.stringify(manifest);
    expect(serialized).not.toContain("storageKey");
    expect(serialized).not.toContain("media/family/media/primary.jpg");
    expect(serialized).not.toContain("password");
    expect(serialized).not.toContain("recoveryCode");
  });

  it("resolves safe media file extensions from MIME types", () => {
    expect(resolveMediaFileExtension("image/jpeg")).toBe("jpg");
    expect(resolveMediaFileExtension("video/mp4")).toBe("mp4");
    expect(resolveMediaFileExtension("application/octet-stream")).toBe("bin");
    expect(resolveMediaFileExtension("IMAGE/PNG")).toBe("png");
  });
});
