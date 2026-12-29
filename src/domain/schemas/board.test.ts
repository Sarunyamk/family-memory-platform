import { describe, expect, it } from "vitest";
import {
  boardLifecycleInputSchema,
  boardSheetLayoutInputSchema,
  createBoardInputSchema,
  deleteBoardInputSchema,
  listBoardsQuerySchema,
  updateBoardInputSchema,
} from "./board";

describe("board domain schemas", () => {
  it("accepts create input with trimmed plain text and valid themes", () => {
    expect(createBoardInputSchema.parse({ name: "  บอร์ดครอบครัว  " })).toEqual({
      name: "บอร์ดครอบครัว",
    });
    expect(
      createBoardInputSchema.parse({
        name: "ทริปครอบครัว",
        description: "  ความทรงจำดีดี  ",
        theme: "travel",
      }),
    ).toEqual({
      name: "ทริปครอบครัว",
      description: "ความทรงจำดีดี",
      theme: "travel",
    });
    expect(
      createBoardInputSchema.parse({
        name: "บอร์ด",
        description: null,
        theme: "good_day",
      }),
    ).toEqual({ name: "บอร์ด", description: null, theme: "good_day" });
  });

  it("rejects invalid create names, descriptions, themes and unknown fields", () => {
    expect(() => createBoardInputSchema.parse({})).toThrow();
    expect(() => createBoardInputSchema.parse({ name: "   " })).toThrow();
    expect(() => createBoardInputSchema.parse({ name: "ก".repeat(81) })).toThrow();
    expect(() => createBoardInputSchema.parse({ name: "บอร์ด", description: "" })).toThrow();
    expect(() =>
      createBoardInputSchema.parse({ name: "บอร์ด", description: "ก".repeat(501) }),
    ).toThrow();
    expect(() => createBoardInputSchema.parse({ name: "บอร์ด", theme: "private" })).toThrow();
    expect(() => createBoardInputSchema.parse({ name: "บอร์ด", extra: "not-allowed" })).toThrow();
  });

  it("requires a board field and expectedBoardRevision on update", () => {
    expect(() => updateBoardInputSchema.parse({ expectedBoardRevision: 1 })).toThrow();
    expect(() => updateBoardInputSchema.parse({ name: "บอร์ด" })).toThrow();
    expect(() =>
      updateBoardInputSchema.parse({ name: "บอร์ด", expectedBoardRevision: 0 }),
    ).toThrow();
    expect(
      updateBoardInputSchema.parse({
        description: null,
        theme: "good_day",
        expectedBoardRevision: 2,
      }),
    ).toEqual({
      description: null,
      theme: "good_day",
      expectedBoardRevision: 2,
    });
    expect(() =>
      updateBoardInputSchema.parse({
        name: "บอร์ด",
        expectedBoardRevision: 1,
        archived: true,
      }),
    ).toThrow();
  });

  it("validates sheet layout bounds, integers and expectedSpaceRevision", () => {
    expect(
      boardSheetLayoutInputSchema.parse({
        x: -100_000,
        y: 100_000,
        width: 320,
        height: 4096,
        expectedSpaceRevision: 1,
      }),
    ).toEqual({
      x: -100_000,
      y: 100_000,
      width: 320,
      height: 4096,
      expectedSpaceRevision: 1,
    });
    expect(() =>
      boardSheetLayoutInputSchema.parse({
        x: 100_001,
        y: 0,
        width: 960,
        height: 640,
        expectedSpaceRevision: 1,
      }),
    ).toThrow();
    expect(() =>
      boardSheetLayoutInputSchema.parse({
        x: 0,
        y: 0,
        width: 319,
        height: 240,
        expectedSpaceRevision: 1,
      }),
    ).toThrow();
    expect(() =>
      boardSheetLayoutInputSchema.parse({
        x: 0,
        y: 0,
        width: 960,
        height: 4097,
        expectedSpaceRevision: 1,
      }),
    ).toThrow();
    expect(() =>
      boardSheetLayoutInputSchema.parse({
        x: 0.5,
        y: 0,
        width: 960,
        height: 640,
        expectedSpaceRevision: 1,
      }),
    ).toThrow();
    expect(() =>
      boardSheetLayoutInputSchema.parse({
        x: 0,
        y: 0,
        width: 960,
        height: 640,
      }),
    ).toThrow();
  });

  it("validates lifecycle and permanent-delete confirmation inputs", () => {
    expect(boardLifecycleInputSchema.parse({ expectedBoardRevision: 3 })).toEqual({
      expectedBoardRevision: 3,
    });
    expect(
      boardLifecycleInputSchema.parse({
        expectedBoardRevision: 3,
        confirmActiveEdits: true,
      }),
    ).toEqual({ expectedBoardRevision: 3, confirmActiveEdits: true });
    expect(() =>
      boardLifecycleInputSchema.parse({
        expectedBoardRevision: 3,
        confirmActiveEdits: false,
      }),
    ).toThrow();
    expect(() =>
      deleteBoardInputSchema.parse({ confirmPermanent: true, expectedBoardRevision: 3 }),
    ).not.toThrow();
    expect(() =>
      deleteBoardInputSchema.parse({ confirmPermanent: false, expectedBoardRevision: 3 }),
    ).toThrow();
    expect(() => deleteBoardInputSchema.parse({ expectedBoardRevision: 3 })).toThrow();
  });

  it("coerces and bounds board list query parameters", () => {
    expect(listBoardsQuerySchema.parse({})).toEqual({});
    expect(listBoardsQuerySchema.parse({ limit: "20" })).toEqual({ limit: 20 });
    expect(listBoardsQuerySchema.parse({ cursor: "abc.def", limit: "100" })).toEqual({
      cursor: "abc.def",
      limit: 100,
    });
    expect(() => listBoardsQuerySchema.parse({ limit: "0" })).toThrow();
    expect(() => listBoardsQuerySchema.parse({ limit: "101" })).toThrow();
    expect(() => listBoardsQuerySchema.parse({ cursor: "" })).toThrow();
    expect(() => listBoardsQuerySchema.parse({ status: "archived" })).toThrow();
  });
});
