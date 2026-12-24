import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MemberProfileDetailView } from "../types";

export function MemberProfileHeaderCard({ member }: { member: MemberProfileDetailView }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="grid size-16 shrink-0 place-items-center rounded-full border border-border bg-gold-soft font-serif text-h2 font-semibold text-foreground"
          >
            {member.initial}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{member.nickname}</CardTitle>
              <Badge tone={member.lifeStatusTone}>{member.lifeStatusLabel}</Badge>
            </div>
            {member.alias ? <CardDescription>ฉายา: {member.alias}</CardDescription> : null}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge tone={member.generationTone}>{member.generationLabel}</Badge>
              <span className="text-meta text-muted">{member.ownerLabel}</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {member.bio ? <p className="text-body text-ink-2">{member.bio}</p> : null}
      </CardContent>
    </Card>
  );
}
