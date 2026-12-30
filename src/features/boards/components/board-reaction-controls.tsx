"use client";

import { joinClassNames } from "@/lib/styles/join-class-names";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardObjectView, BoardReactionValue, BoardStickerObjectView } from "../types";

type ReactableBoardObject = Exclude<BoardObjectView, BoardStickerObjectView>;

export type BoardReactionControlsProps = {
  object: BoardObjectView;
  pending: boolean;
  bloomNonce: number | null;
  onReact: (reaction: BoardReactionValue) => void;
  showTitle?: boolean;
};

function ReactionHeart({ bloomNonce }: { bloomNonce: number | null }) {
  const blooming = bloomNonce !== null;
  return (
    <span
      key={bloomNonce ?? "idle"}
      className={joinClassNames(
        "our-board-react-heart",
        blooming && "our-board-react-heart--bloom",
      )}
      data-bloom={blooming ? "true" : "false"}
      data-bloom-nonce={bloomNonce ?? 0}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="our-board-react-heart-svg">
        <path
          d="M12 20.2C8.4 17.4 4.5 13.9 4.5 9.8A3.8 3.8 0 0 1 12 7.8a3.8 3.8 0 0 1 7.5 2c0 4.1-3.9 7.6-7.5 10.4Z"
          fill="currentColor"
        />
      </svg>
      {blooming ? (
        <>
          <span className="our-board-react-spark our-board-react-spark--one" />
          <span className="our-board-react-spark our-board-react-spark--two" />
          <span className="our-board-react-spark our-board-react-spark--three" />
        </>
      ) : null}
    </span>
  );
}

function ReactionDislikeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="our-board-react-dislike-svg">
      <path
        d="M7 4h9.2l3.3 7.2-5.2 2.1 1.2 5.2c.2.9-.5 1.8-1.4 1.8-.6 0-1.2-.3-1.5-.9L8 12.5H7V4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M7 4H4v8.5h3" fill="none" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function ReactionButtons({
  object,
  pending,
  bloomNonce,
  onReact,
  showTitle,
}: Omit<BoardReactionControlsProps, "object"> & { object: ReactableBoardObject }) {
  const reactions = object.reactions;
  const viewerReaction = reactions.viewerReaction;
  return (
    <div className="flex flex-col gap-2">
      {showTitle ? (
        <h4 className="text-label font-medium text-foreground">
          {BOARDS_CONTENT.reactionSectionTitle}
        </h4>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="our-board-react-button"
          data-active={viewerReaction === "like" ? "true" : "false"}
          data-reaction="like"
          aria-pressed={viewerReaction === "like"}
          disabled={pending}
          onClick={() => onReact("like")}
        >
          <ReactionHeart bloomNonce={bloomNonce} />
          <span>{`${BOARDS_CONTENT.likeLabel} ${reactions.likeCount}`}</span>
        </button>
        <button
          type="button"
          className="our-board-react-button"
          data-active={viewerReaction === "dislike" ? "true" : "false"}
          data-reaction="dislike"
          aria-pressed={viewerReaction === "dislike"}
          disabled={pending}
          onClick={() => onReact("dislike")}
        >
          <ReactionDislikeIcon />
          <span>{`${BOARDS_CONTENT.dislikeLabel} ${reactions.dislikeCount}`}</span>
        </button>
      </div>
      {pending ? (
        <p role="status" className="text-meta font-medium text-primary">
          {BOARDS_CONTENT.reactionPendingLabel}
        </p>
      ) : null}
    </div>
  );
}

/** Like/Dislike toggles for a non-sticker object, with server-confirmed bloom. */
export function BoardReactionControls({
  object,
  pending,
  bloomNonce,
  onReact,
  showTitle = true,
}: BoardReactionControlsProps) {
  return object.type === "sticker" ? (
    <p className="text-meta text-muted">{BOARDS_CONTENT.objectStickerNoReaction}</p>
  ) : (
    <ReactionButtons
      object={object}
      pending={pending}
      bloomNonce={bloomNonce}
      onReact={onReact}
      showTitle={showTitle}
    />
  );
}
