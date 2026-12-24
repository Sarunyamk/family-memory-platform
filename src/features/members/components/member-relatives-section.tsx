import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MemberRelativeGroup } from "../types";

export function MemberRelativesSection({ groups }: { groups: readonly MemberRelativeGroup[] }) {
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
          <CardDescription>
            ข้อมูลความสัมพันธ์จากกราฟครอบครัว (ตัวอย่างสำหรับตรวจรูปแบบการแสดงผล)
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {groups.map((group) => (
            <div key={group.label} className="flex flex-col gap-2">
              <p className="text-meta font-medium text-muted">{group.label}</p>
              <ul className="flex flex-wrap gap-2">
                {group.names.map((name) => (
                  <li key={name}>
                    <Badge tone="neutral">{name}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
