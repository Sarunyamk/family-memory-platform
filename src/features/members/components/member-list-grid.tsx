import { ButtonLink } from "@/components/ui/button-link";
import type { MemberCardView } from "../types";
import { MemberProfileCard } from "./member-profile-card";

export function MemberListGrid({
  cards,
  familyId,
}: {
  cards: readonly MemberCardView[];
  familyId: string;
}) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {cards.map((card) => (
        <li key={card.memberId}>
          <MemberProfileCard
            member={card}
            familyId={familyId}
            footer={
              <ButtonLink
                href={`/families/${familyId}/members/${card.memberId}`}
                variant="secondary"
              >
                ดูโปรไฟล์
              </ButtonLink>
            }
          />
        </li>
      ))}
    </ul>
  );
}
