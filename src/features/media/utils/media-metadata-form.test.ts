import { describe, expect, it } from "vitest";
import {
  addTagMemberId,
  formValuesToMetadataPayload,
  isMetadataFormDirty,
  metadataToFormValues,
  removeTagMemberId,
  resolveTaggedMemberOptions,
} from "./media-metadata-form";

const metadata = {
  name: "ภาพครอบครัว",
  photoDate: "2519",
  tagMemberIds: ["m1", "m2"],
};

describe("media metadata form helpers", () => {
  it("maps server metadata into form values and back, trimming optional text", () => {
    const values = metadataToFormValues(metadata);
    expect(values).toEqual({ name: "ภาพครอบครัว", photoDate: "2519", tagMemberIds: ["m1", "m2"] });
    expect(
      formValuesToMetadataPayload({ name: "  ", photoDate: " 2519 ", tagMemberIds: ["m2"] }),
    ).toEqual({ name: null, photoDate: "2519", tagMemberIds: ["m2"] });
  });

  it("detects dirty name, date, and ordered tag changes", () => {
    expect(isMetadataFormDirty(metadataToFormValues(metadata), metadata)).toBe(false);
    expect(
      isMetadataFormDirty({ ...metadataToFormValues(metadata), name: "ชื่อใหม่" }, metadata),
    ).toBe(true);
    expect(
      isMetadataFormDirty(
        { ...metadataToFormValues(metadata), tagMemberIds: ["m2", "m1"] },
        metadata,
      ),
    ).toBe(true);
    expect(
      isMetadataFormDirty({ ...metadataToFormValues(metadata), photoDate: "" }, metadata),
    ).toBe(true);
  });

  it("adds unique tags, removes tags, and resolves selected/available members", () => {
    expect(addTagMemberId(["m1"], "m2")).toEqual(["m1", "m2"]);
    expect(addTagMemberId(["m1"], "m1")).toEqual(["m1"]);
    expect(removeTagMemberId(["m1", "m2"], "m1")).toEqual(["m2"]);
    const resolved = resolveTaggedMemberOptions(
      [
        { memberId: "m1", nickname: "หนึ่ง" },
        { memberId: "m2", nickname: "สอง" },
        { memberId: "m3", nickname: "สาม" },
      ],
      ["m2", "missing"],
    );
    expect(resolved.selected).toEqual([{ memberId: "m2", nickname: "สอง" }]);
    expect(resolved.available).toEqual([
      { memberId: "m1", nickname: "หนึ่ง" },
      { memberId: "m3", nickname: "สาม" },
    ]);
  });
});
