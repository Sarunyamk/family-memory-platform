import type {
  MemoryLikeStateView,
  MemoryListPageData,
  MemoryListSummaryView,
} from "@/domain/schemas/memory";

export type MemoryListItemView = MemoryListSummaryView;
export type MemoryListPageInfo = MemoryListPageData["pageInfo"];
export type MemoryListData = MemoryListPageData;
export type MemoryLikeToggleData = MemoryLikeStateView;
export type MemoryListStatusFilter = "all" | "published" | "archived";
