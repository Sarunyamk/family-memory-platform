"use client";

import { useRef } from "react";
import { Controller } from "react-hook-form";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { MEMBER_PROFILE_LIMITS } from "@/domain/constants/members";
import {
  MEMBER_BIRTH_MONTHS,
  daysInBirthMonth,
  isValidBirthMonth,
  memberBirthMonthLabel,
} from "@/domain/members/birth-date";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_MANAGEMENT_CONTENT } from "../constants/member-management-content";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import { useMemberProfileForm } from "../hooks/use-member-profile-form";
import { useUnsavedChangesGuard } from "../hooks/use-unsaved-changes-guard";
import type { MemberRelationshipCandidate, MemberRelationshipCouple } from "../types";
import { formatMemberProfileDraftSavedAt } from "../utils/member-profile-draft";
import { parseYearDigits, type MemberProfileFormValues } from "../utils/member-profile-form";
import { BuddhistYearPicker } from "./buddhist-year-picker";
import { InitialRelationshipsSection } from "./initial-relationships-section";
import { MemberCreateImageFields } from "./member-create-image-fields";
import { MemberCreateImageUploadStatus } from "./member-create-image-upload-status";
import { MemberLifeBookColorField } from "./member-life-book-color-field";
import { MemberUnsavedChangesDialog } from "./member-unsaved-changes-dialog";

export type MemberProfileFormProps = {
  mode: "create" | "edit";
  familyId: string;
  memberId?: string;
  viewerUserId: string;
  initialValues: MemberProfileFormValues;
  profileRevision?: number;
  backHref: string;
  relationshipCandidates?: readonly MemberRelationshipCandidate[];
  relationshipCouples?: readonly MemberRelationshipCouple[];
  canUploadProfileImages?: boolean;
};

/**
 * Client form for creating a Member (graph managers) and editing a Member
 * profile (profile owner/custodian/helper). Server validation, duplicate
 * confirmation, and revision conflicts remain authoritative.
 */
export function MemberProfileForm({
  mode,
  familyId,
  memberId,
  viewerUserId,
  initialValues,
  profileRevision,
  backHref,
  relationshipCandidates = [],
  relationshipCouples = [],
  canUploadProfileImages = false,
}: MemberProfileFormProps) {
  const form = useMemberProfileForm({
    mode,
    familyId,
    memberId,
    viewerUserId,
    initialValues,
    profileRevision,
    relationshipCandidates,
    relationshipCouples,
  });
  const guardContainerRef = useRef<HTMLDivElement>(null);
  const guardCancelRef = useRef<HTMLButtonElement>(null);
  const unsavedGuard = useUnsavedChangesGuard({
    active: form.hasUnsavedChanges,
    containerRef: guardContainerRef,
    cancelRef: guardCancelRef,
  });
  const content = MEMBER_MANAGEMENT_CONTENT;
  const relationshipContent = MEMBER_RELATIONSHIP_CONTENT;
  const fields = content.fields;
  const birthKnown = form.birthMode === "known";
  const memberCreated = mode === "create" && form.createdMember !== null;
  const profileHref =
    form.createdMember !== null
      ? `/families/${encodeURIComponent(familyId)}/members/${encodeURIComponent(form.createdMember.memberId)}`
      : backHref;
  const submitDisabled =
    form.isSubmitting || (mode === "edit" && !form.isDirty) || form.conflictLatest !== null;
  const submitLabel = form.isSubmitting
    ? content.submitting
    : mode === "create"
      ? content.createSubmit
      : content.editSubmit;
  const errorTitle = memberCreated ? relationshipContent.errors.genericTitle : content.errorTitle;
  const selectBaseClasses =
    "min-h-12 w-full rounded-md border bg-surface px-3 text-body text-foreground focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-70";
  const selectClasses = joinClassNames(
    selectBaseClasses,
    form.errors.lifeStatus ? "border-danger" : "border-input-border",
  );
  const watchedBirthYearNumber = parseYearDigits(form.watchedBirthYear);
  const watchedBirthMonthNumber = parseYearDigits(form.watchedBirthMonth);
  const maxBirthDay =
    watchedBirthYearNumber !== null && isValidBirthMonth(watchedBirthMonthNumber)
      ? daysInBirthMonth(watchedBirthYearNumber, watchedBirthMonthNumber)
      : 31;
  const birthDayOptions = Array.from({ length: maxBirthDay }, (_, index) => index + 1);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle as="h2">{content.formTitle}</CardTitle>
            <CardDescription>
              {mode === "create" ? content.createFormDescription : content.formDescription}
            </CardDescription>
          </div>
          <AtteeMascot size="sm" state={form.mascotState} className="h-20 w-auto shrink-0" />
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.submit} noValidate className="flex flex-col gap-5">
          <p className="rounded-xl border border-gold-soft/70 bg-gold-pale/40 px-3 py-2 text-meta text-ink-2">
            {content.privacyNote}
          </p>
          {form.draft.restoredAt ? (
            <div
              id="member-profile-draft-restored"
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gold-soft/70 bg-gold-pale/40 px-3 py-2.5 text-meta text-ink-2"
            >
              <div role="status" className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="font-semibold text-foreground">{content.draft.restoredTitle}</p>
                <p>
                  {`${content.draft.restoredDescriptionPrefix}${formatMemberProfileDraftSavedAt(form.draft.restoredAt)}${content.draft.restoredDescriptionSuffix}`}
                </p>
                <p className="text-muted">
                  {mode === "create" ? content.draft.restoredNote : content.draft.restoredNoteEdit}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={form.isSubmitting}
                onClick={form.draft.discard}
              >
                {content.draft.discardAction}
              </Button>
            </div>
          ) : form.draft.hasDraft ? (
            <p role="status" className="text-meta text-muted">
              {content.draft.autosavedNote}
            </p>
          ) : null}
          {form.submitError ? (
            <div
              role="alert"
              className="our-notice-reveal rounded-xl border border-danger/40 bg-danger-soft/50 p-3 text-meta text-danger"
            >
              <p className="font-semibold">{errorTitle}</p>
              <p className="mt-0.5">{form.submitError}</p>
            </div>
          ) : null}
          {form.duplicateWarning ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/50 bg-warning-soft/50 p-3 text-meta text-ink-2"
            >
              <p className="font-semibold text-foreground">{content.duplicateTitle}</p>
              <p>{content.duplicateDescription}</p>
              <div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={form.isSubmitting}
                  onClick={() => {
                    void form.confirmDuplicateSubmit();
                  }}
                >
                  {content.duplicateConfirm}
                </Button>
              </div>
            </div>
          ) : null}
          {form.conflictLatest ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-3 rounded-xl border border-warning/50 bg-warning-soft/40 p-3 text-meta text-ink-2"
            >
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-foreground">{content.conflictTitle}</p>
                <p>{content.conflictDescription}</p>
              </div>
              <div className="rounded-xl border border-gold-soft/70 bg-surface/80 p-3">
                <p className="pb-1 font-semibold text-foreground">
                  {content.conflictLatestHeading}
                </p>
                <dl className="grid gap-1 sm:grid-cols-2">
                  {form.conflictSummary.map((item) => (
                    <div key={item.label} className="flex gap-1.5">
                      <dt className="font-medium">{item.label}:</dt>
                      <dd className="min-w-0 break-words">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="primary"
                  disabled={form.isSubmitting}
                  onClick={form.adoptLatest}
                >
                  {content.conflictUseLatest}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={form.isSubmitting}
                  onClick={() => {
                    void form.overwriteConflictSubmit();
                  }}
                >
                  {content.conflictOverwrite}
                </Button>
              </div>
            </div>
          ) : null}

          {memberCreated ? null : (
            <>
              <fieldset className="flex flex-col gap-4">
                <legend className="flex flex-col gap-0.5">
                  <span className="font-serif text-h3 font-semibold text-foreground">
                    {content.sections.basicTitle}
                  </span>
                  <span className="text-meta text-muted">{content.sections.basicDescription}</span>
                </legend>
                <div className="grid gap-4 md:grid-cols-2">
                  <TextField
                    id="member-profile-nickname"
                    label={fields.nicknameLabel}
                    placeholder={fields.nicknamePlaceholder}
                    hint={fields.nicknameHint}
                    aria-required="true"
                    maxLength={MEMBER_PROFILE_LIMITS.nicknameMaxLength}
                    autoComplete="off"
                    error={form.errors.nickname?.message}
                    {...form.nicknameField}
                  />
                  <TextField
                    id="member-profile-alias"
                    label={fields.aliasLabel}
                    placeholder={fields.aliasPlaceholder}
                    hint={fields.aliasHint}
                    maxLength={MEMBER_PROFILE_LIMITS.aliasMaxLength}
                    autoComplete="off"
                    error={form.errors.alias?.message}
                    {...form.register("alias")}
                  />
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <fieldset className="flex flex-col gap-2">
                      <legend className="text-label font-medium text-foreground">
                        {fields.birthLegend}
                      </legend>
                      <div className="flex flex-wrap gap-3">
                        <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-input-border bg-surface px-4 text-label text-foreground has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
                          <input
                            type="radio"
                            value="known"
                            className="size-5 accent-primary"
                            {...form.register("birthMode")}
                          />
                          <span>{fields.birthKnownOption}</span>
                        </label>
                        <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-input-border bg-surface px-4 text-label text-foreground has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
                          <input
                            type="radio"
                            value="unknown"
                            className="size-5 accent-primary"
                            {...form.register("birthMode")}
                          />
                          <span>{fields.birthUnknownOption}</span>
                        </label>
                      </div>
                    </fieldset>
                    <div className="grid gap-4 md:grid-cols-2">
                      {birthKnown ? (
                        <div className="grid gap-4 md:col-span-2 md:grid-cols-3">
                          <Controller
                            control={form.control}
                            name="birthYear"
                            render={({ field }) => (
                              <BuddhistYearPicker
                                id="member-profile-birth-year"
                                label={fields.birthYearLabel}
                                hint={fields.birthYearHint}
                                error={form.errors.birthYear?.message}
                                value={field.value}
                                purpose="birth"
                                onChange={(next) => {
                                  field.onChange(next);
                                  void form.trigger("birthYear");
                                }}
                              />
                            )}
                          />
                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="member-profile-birth-month"
                              className="text-label font-medium text-foreground"
                            >
                              {fields.birthMonthLabel}
                            </label>
                            <select
                              id="member-profile-birth-month"
                              className={joinClassNames(
                                selectBaseClasses,
                                form.errors.birthMonth ? "border-danger" : "border-input-border",
                              )}
                              aria-required="true"
                              aria-invalid={form.errors.birthMonth ? true : undefined}
                              aria-describedby={
                                form.errors.birthMonth
                                  ? "member-profile-birth-month-error"
                                  : "member-profile-birth-month-hint"
                              }
                              {...form.register("birthMonth", {
                                onChange: () => {
                                  void form.trigger("birthDay");
                                },
                              })}
                            >
                              <option value="">{fields.birthMonthPlaceholder}</option>
                              {MEMBER_BIRTH_MONTHS.map((month) => (
                                <option key={month} value={String(month)}>
                                  {memberBirthMonthLabel(month)}
                                </option>
                              ))}
                            </select>
                            {form.errors.birthMonth ? (
                              <p
                                id="member-profile-birth-month-error"
                                role="alert"
                                className="text-meta font-medium text-danger"
                              >
                                {form.errors.birthMonth.message}
                              </p>
                            ) : (
                              <p
                                id="member-profile-birth-month-hint"
                                className="text-meta text-muted"
                              >
                                {fields.birthMonthHint}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label
                              htmlFor="member-profile-birth-day"
                              className="text-label font-medium text-foreground"
                            >
                              {fields.birthDayLabel}
                            </label>
                            <select
                              id="member-profile-birth-day"
                              className={joinClassNames(
                                selectBaseClasses,
                                form.errors.birthDay ? "border-danger" : "border-input-border",
                              )}
                              aria-invalid={form.errors.birthDay ? true : undefined}
                              aria-describedby={
                                form.errors.birthDay
                                  ? "member-profile-birth-day-error"
                                  : "member-profile-birth-day-hint"
                              }
                              {...form.register("birthDay")}
                            >
                              <option value="">{fields.birthDayPlaceholder}</option>
                              {birthDayOptions.map((day) => (
                                <option key={day} value={String(day)}>
                                  {day}
                                </option>
                              ))}
                            </select>
                            {form.errors.birthDay ? (
                              <p
                                id="member-profile-birth-day-error"
                                role="alert"
                                className="text-meta font-medium text-danger"
                              >
                                {form.errors.birthDay.message}
                              </p>
                            ) : (
                              <p
                                id="member-profile-birth-day-hint"
                                className="text-meta text-muted"
                              >
                                {fields.birthDayHint}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="rounded-md border border-gold-soft/70 bg-background/50 px-3 py-3 text-meta text-ink-2 md:col-span-2">
                          {fields.birthUnknownNote}
                        </p>
                      )}
                      <Controller
                        control={form.control}
                        name="deathYear"
                        render={({ field }) => (
                          <BuddhistYearPicker
                            id="member-profile-death-year"
                            label={fields.deathYearLabel}
                            error={form.errors.deathYear?.message}
                            value={field.value}
                            purpose="death"
                            clearable
                            onChange={(next) => {
                              field.onChange(next);
                              void form.trigger("deathYear");
                            }}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="member-profile-life-status"
                      className="text-label font-medium text-foreground"
                    >
                      {fields.lifeStatusLabel}
                    </label>
                    <select
                      id="member-profile-life-status"
                      className={selectClasses}
                      aria-invalid={form.errors.lifeStatus ? true : undefined}
                      aria-describedby={
                        form.errors.lifeStatus
                          ? "member-profile-life-status-error"
                          : "member-profile-life-status-hint"
                      }
                      {...form.register("lifeStatus")}
                    >
                      {form.lifeStatusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    {form.errors.lifeStatus ? (
                      <p
                        id="member-profile-life-status-error"
                        role="alert"
                        className="text-meta font-medium text-danger"
                      >
                        {form.errors.lifeStatus.message}
                      </p>
                    ) : (
                      <p id="member-profile-life-status-hint" className="text-meta text-muted">
                        {fields.lifeStatusHint}
                      </p>
                    )}
                  </div>
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-4 border-t border-gold-soft/60 pt-4">
                <legend className="flex flex-col gap-0.5">
                  <span className="font-serif text-h3 font-semibold text-foreground">
                    {content.sections.lifeBookColorTitle}
                  </span>
                  <span className="text-meta text-muted">
                    {content.sections.lifeBookColorDescription}
                  </span>
                </legend>
                <Controller
                  control={form.control}
                  name="lifeBookColor"
                  render={({ field }) => (
                    <MemberLifeBookColorField
                      value={field.value}
                      onChange={field.onChange}
                      error={form.errors.lifeBookColor?.message}
                      disabled={form.isSubmitting}
                    />
                  )}
                />
              </fieldset>

              {mode === "create" ? (
                <MemberCreateImageFields
                  familyId={familyId}
                  images={form.createImages}
                  canUploadNewImages={canUploadProfileImages}
                  disabled={form.isSubmitting}
                />
              ) : null}

              <fieldset className="flex flex-col gap-4 border-t border-gold-soft/60 pt-4">
                <legend className="flex flex-col gap-0.5">
                  <span className="font-serif text-h3 font-semibold text-foreground">
                    {content.sections.storyTitle}
                  </span>
                  <span className="text-meta text-muted">{content.sections.storyDescription}</span>
                </legend>
                <div className="grid gap-4 md:grid-cols-2">
                  <TextField
                    id="member-profile-occupation"
                    label={fields.occupationLabel}
                    placeholder={fields.occupationPlaceholder}
                    maxLength={MEMBER_PROFILE_LIMITS.occupationMaxLength}
                    autoComplete="off"
                    error={form.errors.occupation?.message}
                    {...form.register("occupation")}
                  />
                  <TextField
                    id="member-profile-catchphrase"
                    label={fields.catchphraseLabel}
                    placeholder={fields.catchphrasePlaceholder}
                    maxLength={MEMBER_PROFILE_LIMITS.catchphraseMaxLength}
                    autoComplete="off"
                    error={form.errors.catchphrase?.message}
                    {...form.register("catchphrase")}
                  />
                  <TextAreaField
                    id="member-profile-hobbies"
                    label={fields.hobbiesLabel}
                    placeholder={fields.hobbiesPlaceholder}
                    rows={2}
                    maxLength={MEMBER_PROFILE_LIMITS.hobbiesMaxLength}
                    error={form.errors.hobbies?.message}
                    {...form.register("hobbies")}
                  />
                  <TextAreaField
                    id="member-profile-likes"
                    label={fields.likesLabel}
                    placeholder={fields.likesPlaceholder}
                    rows={2}
                    maxLength={MEMBER_PROFILE_LIMITS.likesMaxLength}
                    error={form.errors.likes?.message}
                    {...form.register("likes")}
                  />
                  <TextAreaField
                    id="member-profile-dislikes"
                    label={fields.dislikesLabel}
                    placeholder={fields.dislikesPlaceholder}
                    rows={2}
                    maxLength={MEMBER_PROFILE_LIMITS.dislikesMaxLength}
                    error={form.errors.dislikes?.message}
                    {...form.register("dislikes")}
                  />
                  <TextAreaField
                    id="member-profile-bio"
                    label={fields.bioLabel}
                    placeholder={fields.bioPlaceholder}
                    rows={4}
                    maxLength={MEMBER_PROFILE_LIMITS.bioMaxLength}
                    containerClassName="md:col-span-2"
                    error={form.errors.bio?.message}
                    {...form.register("bio")}
                  />
                </div>
              </fieldset>
            </>
          )}

          {memberCreated && form.createImages.uploadPhase === "uploading" ? (
            <p
              role="status"
              className="rounded-xl border border-gold-soft/70 bg-gold-pale/40 px-3 py-2 text-meta text-ink-2"
            >
              {content.createImages.uploadingProgress}
            </p>
          ) : null}

          {memberCreated && form.createImages.requiresAttention ? (
            <MemberCreateImageUploadStatus familyId={familyId} images={form.createImages} />
          ) : null}

          {mode === "create" ? (
            <InitialRelationshipsSection
              candidates={relationshipCandidates}
              couples={relationshipCouples}
              rows={form.initialRows}
              errorsByRow={form.initialErrors}
              formError={form.initialFormError}
              savedRelationships={form.savedRelationships}
              memberCreated={memberCreated}
              warningCodes={form.initialWarning ? form.initialWarning.codes : null}
              busy={form.isSubmitting}
              onAddRow={form.addInitialRow}
              onRemoveRow={form.removeInitialRow}
              onChangeRow={form.changeInitialRow}
              onDirectionChange={form.changeInitialRowDirection}
              onConfirmWarning={() => {
                void form.confirmInitialWarning();
              }}
              onCancelWarning={form.cancelInitialWarning}
            />
          ) : null}

          {memberCreated ? (
            <div className="flex flex-wrap items-center gap-3 border-t border-gold-soft/60 pt-4">
              {form.initialWarning || form.createImages.blocksRelationships ? null : (
                <Button
                  type="button"
                  disabled={form.isSubmitting}
                  onClick={() => {
                    void form.retryInitialRelationships();
                  }}
                >
                  {form.isSubmitting ? content.submitting : relationshipContent.initial.retrySubmit}
                </Button>
              )}
              <span className="contents" data-unsaved-ignore="true">
                <ButtonLink href={profileHref} variant="secondary">
                  {relationshipContent.initial.goToProfile}
                </ButtonLink>
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 border-t border-gold-soft/60 pt-4">
              <Button type="submit" disabled={submitDisabled}>
                {submitLabel}
              </Button>
              <ButtonLink href={backHref} variant="secondary">
                {mode === "create" ? content.backToMembers : content.backToProfile}
              </ButtonLink>
            </div>
          )}
        </form>
        <MemberUnsavedChangesDialog
          open={unsavedGuard.pendingPath !== null}
          partialCreate={form.createdMember !== null}
          containerRef={guardContainerRef}
          cancelRef={guardCancelRef}
          onStay={unsavedGuard.stay}
          onLeave={unsavedGuard.leave}
          onKeyDown={unsavedGuard.onKeyDown}
        />
      </CardContent>
    </Card>
  );
}
