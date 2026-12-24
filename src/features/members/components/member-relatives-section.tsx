import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MemberRelativeGroupView } from "../types";

export type MemberRelativesSectionProps = {
  groups: readonly MemberRelativeGroupView[];
  familyId: string;
};

export function MemberRelativesSection({ groups, familyId }: MemberRelativesSectionProps) {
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
          <CardTitle>สมาชิกในครอบครัว</CardTitle>
          <CardDescription>ความสัมพันธ์จากกราฟครอบครัว แสดงเฉพาะข้อมูลที่คุณมีสิทธิ์เข้าถึง</CardDescription>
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
