import { describe, expect, it } from "vitest";
import { isMemberImageArrivalActive } from "./is-member-image-arrival-active";

describe("isMemberImageArrivalActive", () => {
  it("activates only for the arrived slot when it has an image", () => {
    expect(
      isMemberImageArrivalActive({ arrivedKind: "portrait", kind: "portrait", hasImage: true }),
    ).toBe(true);
    expect(
      isMemberImageArrivalActive({ arrivedKind: "portrait", kind: "cardImage", hasImage: true }),
    ).toBe(false);
  });

  it("stays inactive when there is no committed image or no arrival", () => {
    expect(
      isMemberImageArrivalActive({ arrivedKind: "portrait", kind: "portrait", hasImage: false }),
    ).toBe(false);
    expect(
      isMemberImageArrivalActive({ arrivedKind: null, kind: "portrait", hasImage: true }),
    ).toBe(false);
  });
});
