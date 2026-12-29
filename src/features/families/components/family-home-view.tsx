import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import type { ViewerContext } from "@/server/families/viewer-context";
import { FAMILY_CONTENT } from "../constants/family-content";
import { FamilyCard } from "./family-card";
import { FamilyWelcomeBack } from "./family-welcome-back";

export function FamilyHomeView({ viewer }: { viewer: ViewerContext }) {
  const displayName = viewer.user.username ?? "ผู้ใช้";
  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <ScrollReveal>
        <header className="flex flex-col gap-2">
          <p className="text-meta font-medium text-primary">พื้นที่ครอบครัว</p>
          <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
            {FAMILY_CONTENT.homeTitle}
          </h1>
          <p className="text-body-large text-ink-2">
            สวัสดี {displayName} — {FAMILY_CONTENT.homeDescription}
          </p>
        </header>
      </ScrollReveal>
      <FamilyWelcomeBack displayName={displayName} />
      {viewer.families.length === 0 ? (
        <ScrollReveal delay={0.06}>
          <EmptyState
            illustration={<AtteeMascot size="md" state="empty" className="mx-auto" />}
            title={FAMILY_CONTENT.noFamiliesTitle}
            description={FAMILY_CONTENT.noFamiliesDescription}
            action={
              <ButtonLink href="/invite" variant="secondary">
                {FAMILY_CONTENT.inviteLinkLabel}
              </ButtonLink>
            }
          />
        </ScrollReveal>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {viewer.families.map((family, index) => (
            <li key={family.id}>
              <ScrollReveal delay={0.06 + index * 0.07} className="h-full">
                <FamilyCard family={family} />
              </ScrollReveal>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
