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
  buildBoardObjectPlacementStyle,
  buildBoardStickyObjectStyle,
  buildBoardTextObjectStyle,
} from "../utils/board-object-preview-style";
import { buildBoardObjectReactionBadge } from "../utils/board-reaction-summary";
import { resolveBoardStickerLabel, resolveBoardStickerPaths } from "../utils/board-sticker";

export type BoardObjectPreviewProps = {
  familyId: string;
  boardName: string;
  object: BoardObjectView;
  sheetWidth: number;
  sheetHeight: number;
  layerIndex: number;
};

type ObjectPreviewBaseProps = {
  familyId: string;
  boardName: string;
  sheetWidth: number;
  sheetHeight: number;
  layerIndex: number;
};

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

function BoardImageObjectPreview({
  familyId,
  boardName,
  object,
  sheetWidth,
  sheetHeight,
  layerIndex,
}: ObjectPreviewBaseProps & { object: BoardImageObjectView }) {
  const media = object.payload.media;
  const mediaId = media.placeholder ? null : media.mediaId;
  const placeholder = <BoardImagePlaceholder label={resolveImagePlaceholderLabel(media.reason)} />;
  const alt = `${BOARDS_CONTENT.imageAltPrefix}: ${boardName}`;
  return (
    <div
      className="our-board-object our-board-object--image"
      data-object-type="image"
      style={buildBoardObjectPlacementStyle({
        transform: object.transform,
        sheetWidth,
        sheetHeight,
        zIndex: layerIndex,
      })}
    >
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
    </div>
  );
}

function BoardTextObjectPreview({
  object,
  sheetWidth,
  sheetHeight,
  layerIndex,
}: ObjectPreviewBaseProps & { object: BoardTextObjectView }) {
  return (
    <div
      className="our-board-object our-board-object--text"
      data-object-type="text"
      style={buildBoardTextObjectStyle({
        transform: object.transform,
        sheetWidth,
        sheetHeight,
        zIndex: layerIndex,
        color: object.payload.color,
        fontSize: object.payload.fontSize,
      })}
    >
      <p className="our-board-text">{object.payload.text}</p>
      <ObjectReactionBadge object={object} />
    </div>
  );
}

function BoardStickyObjectPreview({
  object,
  sheetWidth,
  sheetHeight,
  layerIndex,
}: ObjectPreviewBaseProps & { object: BoardStickyObjectView }) {
  return (
    <div
      className="our-board-object our-board-object--sticky"
      data-object-type="sticky"
      style={buildBoardStickyObjectStyle({
        transform: object.transform,
        sheetWidth,
        sheetHeight,
        zIndex: layerIndex,
        backgroundColor: object.payload.backgroundColor,
        textColor: object.payload.textColor,
        fontSize: object.payload.fontSize,
      })}
    >
      <div className="our-board-sticky-paper">
        <p className="our-board-sticky-text">{object.payload.text}</p>
      </div>
      <ObjectReactionBadge object={object} />
    </div>
  );
}

function MemberTagContent({
  familyId,
  object,
}: {
  familyId: string;
  object: BoardMemberTagObjectView;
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
  return isPlaceholder ? (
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

function BoardMemberTagObjectPreview({
  familyId,
  object,
  sheetWidth,
  sheetHeight,
  layerIndex,
}: ObjectPreviewBaseProps & { object: BoardMemberTagObjectView }) {
  return (
    <div
      className="our-board-object our-board-object--member-tag"
      data-object-type="member_tag"
      style={buildBoardObjectPlacementStyle({
        transform: object.transform,
        sheetWidth,
        sheetHeight,
        zIndex: layerIndex,
      })}
    >
      <MemberTagContent familyId={familyId} object={object} />
      <ObjectReactionBadge object={object} />
    </div>
  );
}

function BoardStickerObjectPreview({
  object,
  sheetWidth,
  sheetHeight,
  layerIndex,
}: ObjectPreviewBaseProps & { object: BoardStickerObjectView }) {
  const paths = resolveBoardStickerPaths(object.payload.stickerAssetId);
  const label = resolveBoardStickerLabel(object.payload.stickerAssetId);
  return (
    <div
      className="our-board-object our-board-object--sticker"
      data-object-type="sticker"
      style={buildBoardObjectPlacementStyle({
        transform: object.transform,
        sheetWidth,
        sheetHeight,
        zIndex: layerIndex,
      })}
    >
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
    </div>
  );
}

/** Read-only preview renderer for the five board object types. */
export function BoardObjectPreview({
  familyId,
  boardName,
  object,
  sheetWidth,
  sheetHeight,
  layerIndex,
}: BoardObjectPreviewProps) {
  const common = { familyId, boardName, sheetWidth, sheetHeight, layerIndex };
  return object.type === "image" ? (
    <BoardImageObjectPreview {...common} object={object} />
  ) : object.type === "text" ? (
    <BoardTextObjectPreview {...common} object={object} />
  ) : object.type === "sticky" ? (
    <BoardStickyObjectPreview {...common} object={object} />
  ) : object.type === "member_tag" ? (
    <BoardMemberTagObjectPreview {...common} object={object} />
  ) : (
    <BoardStickerObjectPreview {...common} object={object} />
  );
}
