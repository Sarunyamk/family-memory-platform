import type { MemberCardView } from "../types";
import { MemberProfileCard } from "./member-profile-card";

export function MemberListGrid({ cards }: { cards: readonly MemberCardView[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {cards.map((card) => (
        <li key={card.memberId}>
          <MemberProfileCard member={card} />
        </li>
      ))}
    </ul>
  );
}
