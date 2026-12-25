import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MemberRelativeGroupView } from "../types";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";

export type MemberRelativesSectionProps = {
  groups: readonly MemberRelativeGroupView[];
  familyId: string;
  manageHref?: string | null;
};

export function MemberRelativesSection({
  groups,
  familyId,
  manageHref = null,
}: MemberRelativesSectionProps) {
  return (
    <section aria-labelledby="member-relatives-heading" className="flex flex-col gap-4">
      <h2
        id="member-relatives-heading"
        className="font-serif text-h2 font-semibold text-foreground"
      >
        ครอบครัว
      </h2>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <CardTitle>สมาชิกในครอบครัว</CardTitle>
              <CardDescription>ความสัมพันธ์จากกราฟครอบครัว แสดงเฉพาะข้อมูลที่คุณมีสิทธิ์เข้าถึง</CardDescription>
            </div>
            {manageHref ? (
              <ButtonLink href={manageHref} variant="secondary">
                {MEMBER_RELATIONSHIP_CONTENT.manageCta}
              </ButtonLink>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {groups.length === 0 ? (
            <p className="text-body text-muted">ยังไม่มีความสัมพันธ์ที่บันทึกไว้สำหรับสมาชิกคนนี้</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {groups.map((group) => (
                <div key={group.label} className="flex flex-col gap-2">
                  <p className="text-meta font-medium text-muted">{group.label}</p>
                  <ul className="flex flex-col gap-2">
                    {group.members.map((member) => (
                      <li key={member.memberId}>
                        <ButtonLink
                          href={`/families/${familyId}/members/${member.memberId}`}
                          variant="secondary"
                          className="w-full justify-start"
                        >
                          {member.nickname}
                        </ButtonLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
