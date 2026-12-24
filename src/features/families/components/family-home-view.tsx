import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import type { ViewerContext } from "@/server/families/viewer-context";
import { FAMILY_CONTENT } from "../constants/family-content";
import { FamilyCard } from "./family-card";

export function FamilyHomeView({ viewer }: { viewer: ViewerContext }) {
  const displayName = viewer.user.username ?? "ผู้ใช้";
  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-meta font-medium text-primary">พื้นที่ครอบครัว</p>
        <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
          {FAMILY_CONTENT.homeTitle}
        </h1>
        <p className="text-body-large text-ink-2">
          สวัสดี {displayName} — {FAMILY_CONTENT.homeDescription}
        </p>
      </header>
      {viewer.families.length === 0 ? (
        <EmptyState
          title={FAMILY_CONTENT.noFamiliesTitle}
          description={FAMILY_CONTENT.noFamiliesDescription}
          action={
            <ButtonLink href="/invite" variant="secondary">
              {FAMILY_CONTENT.inviteLinkLabel}
            </ButtonLink>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {viewer.families.map((family) => (
            <li key={family.id}>
              <FamilyCard family={family} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
