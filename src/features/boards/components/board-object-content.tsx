import Link from "next/link";
import { MediaImage } from "@/features/media/components/media-image";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type {
  BoardImageObjectView,
  BoardMemberTagObjectView,
  BoardObjectView,
  BoardStickerObjectView,
  BoardStickyObjectView,
  BoardTextObjectView,
} from "../types";
import {
  buildBoardObjectCropStyle,
  buildBoardObjectFontSizeCqw,
} from "../utils/board-object-preview-style";
import { buildBoardObjectReactionBadge } from "../utils/board-reaction-summary";
import { resolveBoardStickerLabel, resolveBoardStickerPaths } from "../utils/board-sticker";

const IMAGE_PLACEHOLDER_LABELS: Readonly<Record<string, string>> = {
  hidden: BOARDS_CONTENT.imagePlaceholderHidden,
  consent_hold: BOARDS_CONTENT.imagePlaceholderConsent,
  not_ready: BOARDS_CONTENT.imagePlaceholderNotReady,
};

function resolveImagePlaceholderLabel(reason: string | null): string {
  return reason
    ? (IMAGE_PLACEHOLDER_LABELS[reason] ?? BOARDS_CONTENT.imagePlaceholder)
    : BOARDS_CONTENT.imagePlaceholder;
}

function BoardImagePlaceholder({ label }: { label: string }) {
  return (
    <span className="our-board-image-placeholder">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="our-board-image-placeholder-icon">
        <path
          d="M4 6.5h16v11H4zM7.5 14l3-3 2.5 2.5 2-2 2.5 2.5M8 9.5h.01"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}

function ObjectReactionBadge({ object }: { object: BoardObjectView }) {
  const badge = buildBoardObjectReactionBadge(object);
  return badge ? (
    <span className="our-board-object-reaction" title={badge.ariaLabel}>
      {badge.text}
    </span>
  ) : null;
}

function BoardImageContent({
  familyId,
  boardName,
  object,
}: {
  familyId: string;
  boardName: string;
  object: BoardImageObjectView;
}) {
  const media = object.payload.media;
  const mediaId = media.placeholder ? null : media.mediaId;
  const placeholder = <BoardImagePlaceholder label={resolveImagePlaceholderLabel(media.reason)} />;
  const alt = `${BOARDS_CONTENT.imageAltPrefix}: ${boardName}`;
  return (
    <>
      <div className="our-board-image-frame">
        {mediaId ? (
          <div className="our-board-image-crop">
            <div
              className="our-board-image-crop-inner"
              style={buildBoardObjectCropStyle(object.payload.crop)}
            >
              <MediaImage
                familyId={familyId}
                mediaId={mediaId}
                variant="preview"
                alt={alt}
                className="h-full w-full object-cover"
                fallback={placeholder}
              />
            </div>
          </div>
        ) : (
          placeholder
        )}
      </div>
      <ObjectReactionBadge object={object} />
    </>
  );
}

function BoardTextContent({
  object,
  sheetWidth,
}: {
  object: BoardTextObjectView;
  sheetWidth: number;
}) {
  return (
    <>
      <p
        className="our-board-text"
        style={{
          color: object.payload.color,
          fontSize: buildBoardObjectFontSizeCqw(object.payload.fontSize, sheetWidth),
        }}
      >
        {object.payload.text}
      </p>
      <ObjectReactionBadge object={object} />
    </>
  );
}

function BoardStickyContent({ object }: { object: BoardStickyObjectView }) {
  return (
    <>
      <div className="our-board-sticky-paper">
        <p className="our-board-sticky-text">{object.payload.text}</p>
      </div>
      <ObjectReactionBadge object={object} />
    </>
  );
}

function MemberTagBody({
  familyId,
  object,
  linkEnabled,
}: {
  familyId: string;
  object: BoardMemberTagObjectView;
  linkEnabled: boolean;
}) {
  const member = object.payload.member;
  const memberId = member.memberId;
  const displayName = member.nickname ?? BOARDS_CONTENT.memberPlaceholder;
  const isPlaceholder = member.placeholder || !memberId;
  const image = member.image;
  const imageId = image && !image.placeholder ? image.mediaId : null;
  const initial = Array.from(displayName.trim())[0] ?? "?";
  const avatarFallback = (
    <span className="our-board-member-initial" aria-hidden="true">
      {initial}
    </span>
  );
  const avatar = (
    <span className="our-board-member-avatar">
      {imageId ? (
        <MediaImage
          familyId={familyId}
          mediaId={imageId}
          variant="thumbnail"
          alt=""
          className="h-full w-full object-cover"
          fallback={avatarFallback}
        />
      ) : (
        avatarFallback
      )}
    </span>
  );
  const content = (
    <>
      {avatar}
      <span className="our-board-member-copy">
        <span className="our-board-member-name">{displayName}</span>
        {member.alias && !isPlaceholder ? (
          <span className="our-board-member-alias">{member.alias}</span>
        ) : null}
      </span>
    </>
  );
  return isPlaceholder || !linkEnabled ? (
    <div className="our-board-member-tag">{content}</div>
  ) : (
    <Link
      href={`/families/${familyId}/members/${memberId ?? ""}`}
      className="our-board-member-tag our-board-member-tag--link"
    >
      <span className="sr-only">{`${BOARDS_CONTENT.memberOpenProfilePrefix} `}</span>
      {content}
    </Link>
  );
}

function BoardStickerContent({ object }: { object: BoardStickerObjectView }) {
  const paths = resolveBoardStickerPaths(object.payload.stickerAssetId);
  const label = resolveBoardStickerLabel(object.payload.stickerAssetId);
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={label} className="our-board-sticker">
      {paths.map((path, index) => (
        <path
          key={`${path.slice(0, 12)}-${index}`}
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

export type BoardObjectContentViewProps = {
  familyId: string;
  boardName: string;
  object: BoardObjectView;
  sheetWidth: number;
  interactive: boolean;
};

/** Type-specific visual content for one board object (positioning is on its wrapper). */
export function BoardObjectContentView({
  familyId,
  boardName,
  object,
  sheetWidth,
  interactive,
}: BoardObjectContentViewProps) {
  return object.type === "image" ? (
    <div className="our-board-object-content our-board-object--image" data-object-type="image">
      <BoardImageContent familyId={familyId} boardName={boardName} object={object} />
    </div>
  ) : object.type === "text" ? (
    <div className="our-board-object-content our-board-object--text" data-object-type="text">
      <BoardTextContent object={object} sheetWidth={sheetWidth} />
    </div>
  ) : object.type === "sticky" ? (
    <div
      className="our-board-object-content our-board-object--sticky"
      data-object-type="sticky"
      style={{
        backgroundColor: object.payload.backgroundColor,
        color: object.payload.textColor,
        fontSize: buildBoardObjectFontSizeCqw(object.payload.fontSize, sheetWidth),
      }}
    >
      <BoardStickyContent object={object} />
    </div>
  ) : object.type === "member_tag" ? (
    <div
      className="our-board-object-content our-board-object--member-tag"
      data-object-type="member_tag"
    >
      <MemberTagBody familyId={familyId} object={object} linkEnabled={!interactive} />
      <ObjectReactionBadge object={object} />
    </div>
  ) : (
    <div className="our-board-object-content our-board-object--sticker" data-object-type="sticker">
      <BoardStickerContent object={object} />
    </div>
  );
}
