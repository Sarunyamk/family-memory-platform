import type { MemberProfileDetailView } from "../types";
import { MemberProfileFactsCard } from "./member-profile-facts-card";
import { MemberProfileHeaderCard } from "./member-profile-header-card";

export function MemberProfileOverview({ member }: { member: MemberProfileDetailView }) {
  return (
    <section aria-labelledby="member-profile-overview-heading" className="flex flex-col gap-4">
      <h2
        id="member-profile-overview-heading"
        className="font-serif text-h2 font-semibold text-foreground"
      >
        ข้อมูลสมาชิก
      </h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <MemberProfileHeaderCard member={member} />
        <MemberProfileFactsCard member={member} />
      </div>
    </section>
  );
}
