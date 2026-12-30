import { BOARDS_CONTENT } from "@/features/boards/constants/boards-content";

export default function FamilyBoardsLoading() {
  return (
    <div
      className="min-h-dvh px-4 py-8 sm:px-6"
      aria-busy="true"
      aria-label={BOARDS_CONTENT.wallLoading}
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-meta font-medium text-primary">{BOARDS_CONTENT.eyebrow}</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground">
            {BOARDS_CONTENT.title}
          </h1>
        </div>
        <div
          className="our-board-canvas-viewport our-board-canvas-viewport--loading"
          aria-hidden="true"
        >
          <div className="our-board-canvas-skeleton-sheet our-board-canvas-skeleton-sheet--one" />
          <div className="our-board-canvas-skeleton-sheet our-board-canvas-skeleton-sheet--two" />
          <div className="our-board-canvas-skeleton-sheet our-board-canvas-skeleton-sheet--three" />
        </div>
      </div>
    </div>
  );
}
