export type {
  BoardCountsView,
  BoardDetailView,
  BoardListData,
  BoardListView,
  BoardView,
} from "@/domain/schemas/board";
export type {
  BoardImageObjectView,
  BoardMemberTagObjectView,
  BoardObjectCropView,
  BoardObjectReactionStateView,
  BoardObjectTransform,
  BoardObjectView,
  BoardStickerObjectView,
  BoardStickyObjectView,
  BoardTextObjectView,
} from "@/domain/schemas/board-object";
export type { BoardObjectType, BoardReactionValue } from "@/domain/constants/board-objects";
export type { BoardStatus, BoardTheme } from "@/domain/constants/boards";

export type BoardMediaUploadPhase =
  "idle" | "uploading" | "processing" | "saving" | "duplicate" | "error";

export type BoardSettingsFieldErrors = {
  name?: string;
  description?: string;
  theme?: string;
};

export type BoardMemberOption = {
  memberId: string;
  nickname: string;
  alias: string | null;
};
