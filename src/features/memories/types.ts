import type {
  MemoryLikeStateView,
  MemoryListPageData,
  MemoryListSummaryView,
} from "@/domain/schemas/memory";

export type MemoryListItemView = MemoryListSummaryView;
export type MemoryListPageInfo = MemoryListPageData["pageInfo"];
export type MemoryListData = MemoryListPageData;
export type MemoryLikeToggleData = MemoryLikeStateView;
export type { MemoryLikeStateView };
export type MemoryListStatusFilter = "all" | "published" | "archived";

export type MemoryMemberOption = {
  memberId: string;
  nickname: string;
};

export type MemoryCreateGroupOption = {
  groupId: string;
  name: string;
};

export type MemoryDetailSceneDisplay = {
  sceneId: string;
  mediaId: string | null;
  mediaType: "image" | "video" | null;
  text: string | null;
  unavailableReason: "not_ready" | "hidden" | "consent_hold" | null;
};

export type MemoryDetailDisplay = {
  memoryId: string;
  title: string;
  description: string | null;
  eventDateLabel: string;
  categoryLabel: string;
  themeLabel: string;
  formatLabel: string;
  audienceLabel: string;
  status: "draft" | "published" | "archived";
  statusLabel: string;
  archived: boolean;
  isDraftOnly: boolean;
  canManage: boolean;
  scenes: MemoryDetailSceneDisplay[];
  likes: MemoryLikeStateView | null;
};
