import { describe, expect, it } from "vitest";
import type { FamilyTreeData, TreeMemberView } from "../types";
import {
  getTreeReadableMinZoom,
  resolveTreeFitViewport,
  TREE_DESKTOP_READABLE_MIN_ZOOM,
  TREE_NARROW_READABLE_MIN_ZOOM,
} from "./tree-camera-viewport";

function member(memberId: string, x: number, y: number): TreeMemberView {
  return {
    memberId,
    nickname: memberId,
    alias: null,
    birthYear: null,
    birthYearUnknown: true,
    deathYear: null,
    lifeStatus: "unknown",
    effectiveGeneration: 1,
    computedGeneration: 1,
    hasOverride: false,
    generationConflict: false,
    position: { x, y },
  };
}

function treeWithLayout(params: {
  members: TreeMemberView[];
  width: number;
  height: number;
  rootMemberIds?: string[];
}): FamilyTreeData {
  return {
    familyId: "family-1",
    treeRevision: 1,
    context: {
      rootContext: "family",
      groupContext: null,
      groupName: null,
      rootState: "configured",
      rootMemberIds: params.rootMemberIds ?? ["root"],
    },
    summary: {
      activeMemberCount: params.members.length,
      visibleMemberCount: params.members.length,
      hiddenMemberCount: 0,
      relationshipCount: 0,
      generationCount: 1,
      layout: {
        width: params.width,
        height: params.height,
        cardWidth: 156,
        cardHeight: 204,
        columnGap: 30,
        rowGap: 88,
        padding: 48,
        rowCount: 1,
        columnCount: Math.max(1, params.members.length),
      },
    },
    members: params.members,
    relationships: [],
  };
}

const desktopPadding = { top: 56, right: 78, bottom: 18, left: 24 };
const narrowPadding = { top: 76, right: 14, bottom: 68, left: 14 };

describe("tree camera viewport", () => {
  it("fits the whole branch when cards stay readable", () => {
    const tree = treeWithLayout({
      members: [member("root", 48, 48), member("child", 48, 600), member("right", 500, 48)],
      width: 704,
      height: 852,
    });
    const viewport = resolveTreeFitViewport({
      tree,
      canvasSize: { width: 800, height: 700 },
      padding: desktopPadding,
      viewportWidth: 1280,
    });
    expect(viewport).not.toBeNull();
    // visible bounds: x=48, y=48, width=608, height=756; height limits the fit.
    const zoom = (700 - desktopPadding.top - desktopPadding.bottom) / 756;
    expect(viewport?.zoom).toBeCloseTo(zoom, 6);
    expect(viewport?.x).toBeCloseTo(400 - (48 + 608 / 2) * zoom, 6);
    expect(viewport?.y).toBeCloseTo(desktopPadding.top - 48 * zoom, 6);
    expect(viewport?.zoom).toBeGreaterThanOrEqual(TREE_DESKTOP_READABLE_MIN_ZOOM);
  });

  it("centers on the root at readable zoom on narrow screens instead of shrinking cards", () => {
    const tree = treeWithLayout({
      members: [member("root", 48, 48), member("far", 1200, 48)],
      width: 1400,
      height: 900,
    });
    const viewport = resolveTreeFitViewport({
      tree,
      canvasSize: { width: 360, height: 520 },
      padding: narrowPadding,
      viewportWidth: 390,
    });
    const rootCenter = { x: 48 + 156 / 2, y: 48 + 204 / 2 };
    expect(viewport?.zoom).toBe(TREE_NARROW_READABLE_MIN_ZOOM);
    expect(viewport?.x).toBeCloseTo(360 / 2 - rootCenter.x * TREE_NARROW_READABLE_MIN_ZOOM, 6);
    expect(viewport?.y).toBeCloseTo(520 / 2 - rootCenter.y * TREE_NARROW_READABLE_MIN_ZOOM, 6);
  });

  it("uses the desktop readable threshold above the narrow breakpoint", () => {
    expect(getTreeReadableMinZoom(767)).toBe(TREE_NARROW_READABLE_MIN_ZOOM);
    expect(getTreeReadableMinZoom(768)).toBe(TREE_DESKTOP_READABLE_MIN_ZOOM);
    const tree = treeWithLayout({
      members: [member("root", 48, 48), member("far", 3800, 48)],
      width: 4000,
      height: 900,
    });
    const viewport = resolveTreeFitViewport({
      tree,
      canvasSize: { width: 1280, height: 900 },
      padding: desktopPadding,
      viewportWidth: 1280,
    });
    expect(viewport?.zoom).toBe(TREE_DESKTOP_READABLE_MIN_ZOOM);
  });

  it("returns null when the canvas or tree has no measurable layout", () => {
    const tree = treeWithLayout({ members: [member("root", 48, 48)], width: 600, height: 900 });
    expect(
      resolveTreeFitViewport({
        tree,
        canvasSize: { width: 0, height: 700 },
        padding: desktopPadding,
        viewportWidth: 1280,
      }),
    ).toBeNull();
    const emptyTree = treeWithLayout({ members: [], width: 0, height: 0, rootMemberIds: [] });
    expect(
      resolveTreeFitViewport({
        tree: emptyTree,
        canvasSize: { width: 800, height: 700 },
        padding: desktopPadding,
        viewportWidth: 1280,
      }),
    ).toBeNull();
  });
});
