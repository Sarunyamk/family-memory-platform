import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MemberProfileDetailView } from "../types";

export function MemberProfileFactsCard({ member }: { member: MemberProfileDetailView }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>ข้อมูลส่วนตัว</CardTitle>
        <CardDescription>ข้อมูลพื้นฐานที่ครอบครัวช่วยกันจดจำไว้</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body">
          {member.facts.map((fact) => (
            <div key={fact.label} className="contents">
              <dt className="font-medium text-muted">{fact.label}</dt>
              <dd className="text-foreground">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
