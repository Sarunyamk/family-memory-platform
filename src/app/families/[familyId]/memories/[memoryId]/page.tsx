import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { AmbientPhotoFloat } from "@/components/motion/ambient-photo-float";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { MediaImage } from "@/features/media/components/media-image";
import { MEMORIES_CONTENT } from "@/features/memories/constants/memories-content";
import { MemoryDraftMetadataForm } from "@/features/memories/components/memory-draft-metadata-form";
import { MemoryLifecycleActions } from "@/features/memories/components/memory-lifecycle-actions";
import { MemorySceneAlbumFan } from "@/features/memories/components/memory-scene-album-fan";
import { MemorySceneManager } from "@/features/memories/components/memory-scene-manager";
import { MemoryScenePlayer } from "@/features/memories/components/memory-scene-player";
import { MemoryStoryAmbientScroll } from "@/features/memories/components/memory-story-ambient-scroll";
import { MemoryLikeControl } from "@/features/memories/components/memory-like-control";
import { MemoryLikeProvider } from "@/features/memories/components/memory-like-provider";
import { MemoryMascotPeek } from "@/features/memories/components/memory-mascot-peek";
import { MemoryTagActions } from "@/features/memories/components/memory-tag-actions";
import { getDatePartsInTimeZone } from "@/domain/members/birth-date";
import { MemoryAnniversaryNote } from "@/features/memories/components/memory-anniversary-note";
import { MemoryFirstSprout } from "@/features/memories/components/memory-first-sprout";
import { MemoryRemembranceFade } from "@/features/memories/components/memory-remembrance-fade";
import { loadMemoryDetailPageData } from "@/features/memories/server/load-memory-detail-page-data";
import { buildMemoryDetailDisplay } from "@/features/memories/utils/build-memory-detail-display";
import {
  isOldMemoryPhoto,
  resolveMemoryAnniversaryYears,
} from "@/features/memories/utils/memory-milestones";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type MemoryDetailPageProps = {
  params: Promise<{ familyId: string; memoryId: string }>;
};

function SceneMediaFallback() {
  return (
    <span
      aria-hidden="true"
      className="grid h-full w-full place-items-center bg-gold-pale/70 p-3 text-center text-meta font-medium text-muted"
    >
      {MEMORIES_CONTENT.coverPlaceholder}
    </span>
  );
}

async function MemoryDetailPage({ params }: MemoryDetailPageProps) {
  const { familyId, memoryId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/memories/${memoryId}`,
  });
  const data = await loadMemoryDetailPageData({
    actor: context.session.user,
    familyId,
    memoryId,
  });
  const display = buildMemoryDetailDisplay(data.detail);
  const likes = display.likes;
  const statusTone = display.archived ? "warning" : display.isDraftOnly ? "neutral" : "success";
  const draft = data.detail.draft;
  const draftInitialValues = draft
    ? {
        title: draft.title ?? "",
        description: draft.description ?? "",
        category: draft.category,
        theme: draft.theme,
        format: draft.format,
        audienceGroupId: draft.audience === "family" ? "" : draft.audience.groupId,
        eventPrecision: draft.eventDate.precision,
        eventYear: draft.eventDate.precision === "unknown" ? "" : String(draft.eventDate.year),
        eventMonth:
          draft.eventDate.precision === "month" || draft.eventDate.precision === "day"
            ? String(draft.eventDate.month)
            : "",
        eventDay: draft.eventDate.precision === "day" ? String(draft.eventDate.day) : "",
        coverMediaId: draft.coverMediaId ?? "",
        tagMemberIds: draft.tagMemberIds,
      }
    : null;
  const canEditDraft = draftInitialValues !== null && display.status !== "archived";
  const storyReaderMode = !display.isDraftOnly;
  const todayParts = getDatePartsInTimeZone(new Date(), context.family.timezone);
  const todayYearBE = todayParts.year + 543;
  const publishedEdition = data.detail.published;
  const anniversaryYears = publishedEdition
    ? resolveMemoryAnniversaryYears(publishedEdition.eventDate, {
        yearBE: todayYearBE,
        month: todayParts.month,
        day: todayParts.day,
      })
    : null;
  const oldPhotoReveal = publishedEdition
    ? isOldMemoryPhoto(publishedEdition.eventDate, todayYearBE)
    : false;
  const isFirstPublishedMemory = display.status === "published" && data.publishedMemoryCount === 1;

  return (
    <FamilyAppShell activeNav="stories" viewer={context.viewer} family={context.shellFamily}>
      {storyReaderMode ? <MemoryStoryAmbientScroll /> : null}
      <div className="relative z-10 flex flex-col gap-6 sm:gap-8">
        <div>
          <ButtonLink href={`/families/${familyId}/memories`} variant="ghost">
            {MEMORIES_CONTENT.backToMemories}
          </ButtonLink>
        </div>
        <ScrollReveal className="flex flex-col gap-6 sm:gap-8">
          <header className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-meta font-medium text-primary">{MEMORIES_CONTENT.detailEyebrow}</p>
              <Badge tone={statusTone}>{display.statusLabel}</Badge>
            </div>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {display.title}
            </h1>
            <p className="text-body-large text-ink-2">
              {display.description ?? MEMORIES_CONTENT.detailNoDescription}
            </p>
            {display.isDraftOnly ? (
              <p
                role="status"
                className="rounded-xl border border-border bg-gold-pale/50 px-3 py-2.5 text-meta font-medium text-foreground"
              >
                {MEMORIES_CONTENT.detailDraftNote}
              </p>
            ) : null}
          </header>

          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral">{display.eventDateLabel}</Badge>
            <Badge tone="primary">{display.categoryLabel}</Badge>
            <Badge tone="neutral">{display.themeLabel}</Badge>
            <Badge tone="neutral">{display.formatLabel}</Badge>
            <Badge tone="neutral">{display.audienceLabel}</Badge>
          </div>
        </ScrollReveal>

        <MemoryFirstSprout
          familyId={familyId}
          memoryId={display.memoryId}
          isFirstPublished={isFirstPublishedMemory}
        />
        {storyReaderMode && data.remembranceNames.length > 0 ? (
          <MemoryRemembranceFade names={data.remembranceNames} />
        ) : null}
        {storyReaderMode ? <MemoryAnniversaryNote years={anniversaryYears} /> : null}

        {display.canManage ? (
          <MemoryLifecycleActions
            familyId={familyId}
            memoryId={display.memoryId}
            status={display.status}
            draftRevision={data.detail.draftRevision}
            statusRevision={data.detail.statusRevision}
          />
        ) : null}

        {canEditDraft && draftInitialValues ? (
          <MemoryDraftMetadataForm
            key={`draft-meta-${data.detail.draftRevision}`}
            familyId={familyId}
            memoryId={display.memoryId}
            expectedDraftRevision={data.detail.draftRevision}
            initialValues={draftInitialValues}
            members={data.members}
            groups={data.groups}
          />
        ) : null}

        {canEditDraft && draft ? (
          <MemorySceneManager
            familyId={familyId}
            memoryId={display.memoryId}
            initialScenes={draft.scenes}
            initialDraftRevision={data.detail.draftRevision}
          />
        ) : null}

        <section aria-labelledby="memory-detail-tags-heading" className="flex flex-col gap-2">
          <h2
            id="memory-detail-tags-heading"
            className="font-serif text-h2 font-semibold text-foreground"
          >
            {MEMORIES_CONTENT.detailTagsTitle}
          </h2>
          {data.tagMembers.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {data.tagMembers.map((member) => (
                <li key={member.memberId}>
                  <Badge tone="primary">{member.nickname}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-meta text-muted">{MEMORIES_CONTENT.detailTagsEmpty}</p>
          )}
          {display.archived ? null : (
            <MemoryTagActions
              familyId={familyId}
              memoryId={display.memoryId}
              expectedDraftRevision={data.detail.draftRevision}
              selfUntagMembers={data.viewerTagActions.selfUntagMembers}
              pendingTagConsents={data.viewerTagActions.pendingTagConsents}
            />
          )}
        </section>

        <MemoryLikeProvider
          familyId={familyId}
          memoryId={display.memoryId}
          initialLikes={likes}
          canToggle={!display.archived}
        >
          {likes ? (
            <section
              aria-labelledby="memory-detail-likes-heading"
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft"
            >
              <h2
                id="memory-detail-likes-heading"
                className="font-serif text-h2 font-semibold text-foreground"
              >
                {MEMORIES_CONTENT.detailLikesTitle}
              </h2>
              <MemoryLikeControl />
            </section>
          ) : null}

          <section aria-labelledby="memory-detail-scenes-heading" className="flex flex-col gap-4">
            <h2
              id="memory-detail-scenes-heading"
              className="font-serif text-h2 font-semibold text-foreground"
            >
              {MEMORIES_CONTENT.detailScenesTitle}
            </h2>
            {display.scenes.length > 0 ? (
              <>
                <ScrollReveal delay={0.04}>
                  <MemoryScenePlayer
                    key={`player-${display.memoryId}-${display.scenes.length}`}
                    familyId={familyId}
                    scenes={display.scenes}
                    oldPhotoReveal={oldPhotoReveal}
                  />
                </ScrollReveal>
                <MemorySceneAlbumFan familyId={familyId} scenes={display.scenes} />
              </>
            ) : null}
            {display.scenes.length === 0 ? (
              <ScrollReveal delay={0.08}>
                <EmptyState
                  illustration={<MemoryMascotPeek />}
                  title={MEMORIES_CONTENT.detailScenesEmptyTitle}
                  description={MEMORIES_CONTENT.detailScenesEmptyDescription}
                />
              </ScrollReveal>
            ) : (
              <ScrollReveal delay={0.08}>
                <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {display.scenes.map((scene, index) => {
                    const sceneNumber = index + 1;
                    const isVideo = scene.mediaType === "video";
                    const canShowMedia = Boolean(scene.mediaId) && !scene.unavailableReason;
                    const altPrefix = isVideo
                      ? MEMORIES_CONTENT.detailSceneVideoAltPrefix
                      : MEMORIES_CONTENT.detailSceneAltPrefix;
                    return (
                      <li key={scene.sceneId}>
                        <article className="flex h-full flex-col overflow-hidden rounded-[20px] border border-gold-soft/70 bg-surface/95 shadow-soft">
                          <div
                            className={
                              isVideo
                                ? "relative aspect-video w-full overflow-hidden border-b border-gold-soft/60 bg-gold-pale/60"
                                : "relative aspect-[4/3] w-full overflow-hidden border-b border-gold-soft/60 bg-gold-pale/60"
                            }
                          >
                            {canShowMedia && scene.mediaId ? (
                              isVideo ? (
                                <MediaImage
                                  familyId={familyId}
                                  mediaId={scene.mediaId}
                                  variant="poster"
                                  alt={`${altPrefix} ${sceneNumber}`}
                                  className="h-full w-full object-cover"
                                  fallback={<SceneMediaFallback />}
                                />
                              ) : (
                                <AmbientPhotoFloat
                                  variant={index}
                                  className="relative h-full w-full"
                                >
                                  <MediaImage
                                    familyId={familyId}
                                    mediaId={scene.mediaId}
                                    variant="preview"
                                    alt={`${altPrefix} ${sceneNumber}`}
                                    className="h-full w-full object-cover"
                                    fallback={<SceneMediaFallback />}
                                  />
                                </AmbientPhotoFloat>
                              )
                            ) : (
                              <p className="grid h-full w-full place-items-center bg-gold-pale/70 p-4 text-center text-meta font-medium text-muted">
                                {MEMORIES_CONTENT.detailSceneUnavailable}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-1 flex-col gap-1 p-4">
                            <p className="text-meta text-muted">
                              {`${MEMORIES_CONTENT.detailScenePositionPrefix} ${sceneNumber}`}
                            </p>
                            {scene.text ? (
                              <p className="text-body text-ink-2">{scene.text}</p>
                            ) : null}
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ol>
              </ScrollReveal>
            )}
          </section>
        </MemoryLikeProvider>
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/memories/[memoryId]", MemoryDetailPage);
