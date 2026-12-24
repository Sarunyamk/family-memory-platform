"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { MEDIA_LIBRARY_CONTENT } from "../constants/media-library-content";
import { useMediaLibraryDetail } from "../hooks/use-media-library-detail";
import type { MediaLibraryMemberOption } from "../types";
import { resolveTaggedMemberOptions } from "../utils/media-metadata-form";
import { MediaImage } from "./media-image";

function DetailPlaceholder() {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gold-pale/70 font-serif text-h2 font-semibold text-primary/80"
    >
      รูป
    </span>
  );
}

export type MediaLibraryDetailPanelProps = {
  familyId: string;
  mediaId: string;
  members: readonly MediaLibraryMemberOption[];
  onClose: () => void;
  onMutated: () => void;
};

/**
 * Manager/viewer detail panel: optional source metadata editing with conflict
 * review, plus hide/unhide impact confirmation. All authority checks replay on
 * the server; controls are only progressive enhancement.
 */
export function MediaLibraryDetailPanel({
  familyId,
  mediaId,
  members,
  onClose,
  onMutated,
}: MediaLibraryDetailPanelProps) {
  const panel = useMediaLibraryDetail({ familyId, mediaId, onMutated });
  const detail = panel.detail;
  const tagOptions = resolveTaggedMemberOptions(members, panel.form.tagMemberIds);
  const conflictTagOptions = resolveTaggedMemberOptions(
    members,
    panel.conflictLatest?.sourceMetadata.tagMemberIds ?? [],
  );
  const detailTitle = detail?.sourceMetadata.name ?? MEDIA_LIBRARY_CONTENT.itemUntitled;
  const showDetail = panel.loadPhase === "idle" && detail !== null;

  return (
    <aside
      id="media-library-detail"
      aria-labelledby="media-library-detail-heading"
      className="flex flex-col gap-4 rounded-2xl border border-gold-soft/70 bg-surface/95 p-4 shadow-card sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2
            id="media-library-detail-heading"
            className="font-serif text-h3 font-semibold text-foreground"
          >
            {MEDIA_LIBRARY_CONTENT.detailTitle}
          </h2>
          {showDetail ? <p className="break-words text-meta text-muted">{detailTitle}</p> : null}
        </div>
        <Button type="button" variant="ghost" onClick={onClose}>
          {MEDIA_LIBRARY_CONTENT.detailClose}
        </Button>
      </div>
      {panel.loadPhase === "loading" ? (
        <div className="flex items-center gap-3">
          <AtteeMascot size="sm" state="loading" className="h-16 w-auto" />
          <p role="status" className="text-meta text-muted">
            {MEDIA_LIBRARY_CONTENT.detailLoading}
          </p>
        </div>
      ) : null}
      {panel.loadPhase === "error" ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <span>
            {MEDIA_LIBRARY_CONTENT.detailErrorPrefix}
            {panel.loadError}
          </span>
          <Button type="button" variant="secondary" onClick={panel.reloadDetail}>
            {MEDIA_LIBRARY_CONTENT.detailRefresh}
          </Button>
        </div>
      ) : null}
      {showDetail && detail ? (
        <>
          <div className="flex gap-3">
            <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-[24px_24px_10px_10px] border border-gold-soft bg-gold-pale">
              {detail.visibility === "visible" && !detail.consentHold ? (
                <MediaImage
                  familyId={familyId}
                  mediaId={detail.mediaId}
                  variant="preview"
                  alt={detailTitle}
                  className="h-full w-full object-cover"
                  fallback={<DetailPlaceholder />}
                  loading="eager"
                />
              ) : (
                <div className="grid h-full w-full place-items-center p-2 text-center text-meta text-muted">
                  {MEDIA_LIBRARY_CONTENT.itemHiddenNoPreview}
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex flex-wrap gap-1.5">
                {detail.visibility === "hidden" ? (
                  <Badge tone="neutral">{MEDIA_LIBRARY_CONTENT.itemHiddenBadge}</Badge>
                ) : null}
                {detail.consentHold ? (
                  <Badge tone="warning">{MEDIA_LIBRARY_CONTENT.itemConsentHoldBadge}</Badge>
                ) : null}
                {detail.uploadedByMe ? (
                  <Badge tone="primary">{MEDIA_LIBRARY_CONTENT.itemUploadedByMe}</Badge>
                ) : null}
              </div>
              <p className="text-meta text-ink-2">
                {`${MEDIA_LIBRARY_CONTENT.detailImpactPrefix} ${detail.impact.visibleReferenceCount} ${MEDIA_LIBRARY_CONTENT.detailImpactSuffix}`}
              </p>
              {detail.visibility === "hidden" ? (
                <p className="rounded-xl border border-gold-soft/70 bg-background/50 px-3 py-2 text-meta text-ink-2">
                  {MEDIA_LIBRARY_CONTENT.detailHiddenNotice}
                </p>
              ) : null}
              {detail.consentHold ? (
                <p className="rounded-xl border border-warning/40 bg-warning-soft/50 px-3 py-2 text-meta font-medium text-warning">
                  {MEDIA_LIBRARY_CONTENT.detailConsentBlocked}
                </p>
              ) : null}
            </div>
          </div>
          {panel.visibilityMessage ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
            >
              {panel.visibilityMessage}
            </p>
          ) : null}
          {panel.visibilityError ? (
            <p
              role="alert"
              className="rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
            >
              {panel.visibilityError}
            </p>
          ) : null}
          {detail.canManageVisibility && detail.visibility === "visible" ? (
            <div className="flex flex-col gap-2">
              {panel.confirmAction === "hide" ? (
                <div className="flex flex-col gap-3 rounded-xl border border-danger/40 bg-danger-soft/40 p-3">
                  <h3 className="font-serif text-label font-semibold text-foreground">
                    {MEDIA_LIBRARY_CONTENT.hideConfirmTitle}
                  </h3>
                  <p className="text-meta text-ink-2">
                    {MEDIA_LIBRARY_CONTENT.hideConfirmDescription}
                  </p>
                  <p className="text-meta font-medium text-danger">
                    {`${MEDIA_LIBRARY_CONTENT.hideConfirmImpactPrefix} ${detail.impact.visibleReferenceCount} ${MEDIA_LIBRARY_CONTENT.hideConfirmImpactSuffix}`}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="danger"
                      disabled={panel.visibilityBusy}
                      onClick={() => {
                        void panel.confirmVisibilityAction();
                      }}
                    >
                      {panel.visibilityBusy
                        ? MEDIA_LIBRARY_CONTENT.formSaving
                        : MEDIA_LIBRARY_CONTENT.hideConfirmButton}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={panel.visibilityBusy}
                      onClick={panel.cancelVisibilityAction}
                    >
                      {MEDIA_LIBRARY_CONTENT.hideCancel}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => panel.requestVisibilityAction("hide")}
                >
                  {MEDIA_LIBRARY_CONTENT.hideAction}
                </Button>
              )}
            </div>
          ) : null}
          {detail.canManageVisibility && detail.visibility === "hidden" ? (
            <div className="flex flex-col gap-2">
              {panel.confirmAction === "unhide" && panel.canUnhide ? (
                <div className="flex flex-col gap-3 rounded-xl border border-gold-soft/80 bg-background/50 p-3">
                  <h3 className="font-serif text-label font-semibold text-foreground">
                    {MEDIA_LIBRARY_CONTENT.unhideConfirmTitle}
                  </h3>
                  <p className="text-meta text-ink-2">
                    {MEDIA_LIBRARY_CONTENT.unhideConfirmDescription}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      disabled={panel.visibilityBusy}
                      onClick={() => {
                        void panel.confirmVisibilityAction();
                      }}
                    >
                      {panel.visibilityBusy
                        ? MEDIA_LIBRARY_CONTENT.formSaving
                        : MEDIA_LIBRARY_CONTENT.unhideConfirmButton}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={panel.visibilityBusy}
                      onClick={panel.cancelVisibilityAction}
                    >
                      {MEDIA_LIBRARY_CONTENT.hideCancel}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!panel.canUnhide}
                  onClick={() => panel.requestVisibilityAction("unhide")}
                >
                  {MEDIA_LIBRARY_CONTENT.unhideAction}
                </Button>
              )}
            </div>
          ) : null}
          <form
            className="flex flex-col gap-3 border-t border-gold-soft/60 pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              void panel.saveMetadata();
            }}
          >
            <h3 className="font-serif text-label font-semibold text-foreground">
              {MEDIA_LIBRARY_CONTENT.formSectionTitle}
            </h3>
            {!panel.canEditMetadata ? (
              <p className="text-meta text-muted">{MEDIA_LIBRARY_CONTENT.formReadOnly}</p>
            ) : null}
            {panel.conflictLatest ? (
              <div className="flex flex-col gap-2 rounded-xl border border-warning/50 bg-warning-soft/40 p-3 text-meta text-ink-2">
                <p className="font-semibold text-foreground">
                  {MEDIA_LIBRARY_CONTENT.formConflictTitle}
                </p>
                <p>{MEDIA_LIBRARY_CONTENT.formConflictDescription}</p>
                <dl className="grid gap-1">
                  <div className="flex gap-2">
                    <dt className="font-medium">{MEDIA_LIBRARY_CONTENT.formConflictLatestName}:</dt>
                    <dd>
                      {panel.conflictLatest.sourceMetadata.name ??
                        MEDIA_LIBRARY_CONTENT.emptyValueLabel}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium">
                      {MEDIA_LIBRARY_CONTENT.formConflictLatestPhotoDate}:
                    </dt>
                    <dd>
                      {panel.conflictLatest.sourceMetadata.photoDate ??
                        MEDIA_LIBRARY_CONTENT.emptyValueLabel}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium">{MEDIA_LIBRARY_CONTENT.formConflictLatestTags}:</dt>
                    <dd>
                      {conflictTagOptions.selected.length > 0
                        ? conflictTagOptions.selected.map((member) => member.nickname).join(", ")
                        : MEDIA_LIBRARY_CONTENT.formNoTags}
                    </dd>
                  </div>
                </dl>
                <div>
                  <Button type="button" variant="secondary" onClick={panel.adoptLatest}>
                    {MEDIA_LIBRARY_CONTENT.formConflictUseLatest}
                  </Button>
                </div>
              </div>
            ) : null}
            <TextField
              id="media-metadata-name"
              label={MEDIA_LIBRARY_CONTENT.formNameLabel}
              hint={MEDIA_LIBRARY_CONTENT.formNameHint}
              value={panel.form.name}
              maxLength={100}
              disabled={!panel.canEditMetadata || panel.saving}
              onChange={(event) => panel.setName(event.target.value)}
              autoComplete="off"
            />
            <TextField
              id="media-metadata-photo-date"
              label={MEDIA_LIBRARY_CONTENT.formPhotoDateLabel}
              hint={MEDIA_LIBRARY_CONTENT.formPhotoDateHint}
              value={panel.form.photoDate}
              maxLength={32}
              disabled={!panel.canEditMetadata || panel.saving}
              onChange={(event) => panel.setPhotoDate(event.target.value)}
              autoComplete="off"
            />
            <div className="flex flex-col gap-2">
              <p className="text-label font-medium text-foreground">
                {MEDIA_LIBRARY_CONTENT.formTagsLabel}
              </p>
              <p className="text-meta text-muted">{MEDIA_LIBRARY_CONTENT.formTagsHint}</p>
              <ul className="flex flex-wrap gap-2">
                {tagOptions.selected.length > 0 ? (
                  tagOptions.selected.map((member) => (
                    <li key={member.memberId}>
                      <button
                        type="button"
                        disabled={!panel.canEditMetadata || panel.saving}
                        onClick={() => panel.removeTag(member.memberId)}
                        aria-label={`${MEDIA_LIBRARY_CONTENT.formRemoveTagPrefix} ${member.nickname}`}
                        className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-input-border bg-surface px-4 text-meta font-medium text-foreground transition-colors hover:bg-gold-pale/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span>{member.nickname}</span>
                        <span aria-hidden="true">×</span>
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="text-meta text-muted">{MEDIA_LIBRARY_CONTENT.formNoTags}</li>
                )}
              </ul>
              <div className="flex flex-wrap items-end gap-2">
                <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
                  <label
                    htmlFor="media-metadata-tag-select"
                    className="text-label font-medium text-foreground"
                  >
                    {MEDIA_LIBRARY_CONTENT.formTagSelectLabel}
                  </label>
                  <select
                    id="media-metadata-tag-select"
                    value={panel.pendingTagMemberId}
                    disabled={
                      !panel.canEditMetadata || panel.saving || tagOptions.available.length === 0
                    }
                    onChange={(event) => panel.setPendingTagMemberId(event.target.value)}
                    className="min-h-12 w-full rounded-md border border-input-border bg-surface px-3 text-body text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">{MEDIA_LIBRARY_CONTENT.formTagSelectPlaceholder}</option>
                    {tagOptions.available.map((member) => (
                      <option key={member.memberId} value={member.memberId}>
                        {member.nickname}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!panel.canEditMetadata || panel.saving || !panel.pendingTagMemberId}
                  onClick={panel.addPendingTag}
                >
                  {MEDIA_LIBRARY_CONTENT.formAddTag}
                </Button>
              </div>
            </div>
            {panel.formError ? (
              <p
                role="alert"
                className="rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
              >
                {panel.formError}
              </p>
            ) : null}
            {panel.formMessage ? (
              <p
                role="status"
                aria-live="polite"
                className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
              >
                {panel.formMessage}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="primary"
                disabled={!panel.canEditMetadata || panel.saving || !panel.dirty}
              >
                {panel.saving ? MEDIA_LIBRARY_CONTENT.formSaving : MEDIA_LIBRARY_CONTENT.formSave}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={!panel.dirty || panel.saving}
                onClick={panel.resetForm}
              >
                {MEDIA_LIBRARY_CONTENT.formReset}
              </Button>
            </div>
          </form>
        </>
      ) : null}
    </aside>
  );
}
