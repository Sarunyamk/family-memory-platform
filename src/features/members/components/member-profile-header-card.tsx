import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MemberProfileDetailView } from "../types";
import { MemberAvatar } from "./member-avatar";
import { MemberLifeBookOpenTrigger } from "./member-life-book-open-trigger";

export function MemberProfileHeaderCard({
  member,
  familyId,
  hasLifeBook = false,
}: {
  member: MemberProfileDetailView;
  familyId: string;
  hasLifeBook?: boolean;
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start gap-4">
          <MemberAvatar
            familyId={familyId}
            image={member.displayImage}
            initial={member.initial}
            nickname={member.nickname}
            size="lg"
          />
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
      <CardContent className="flex flex-col gap-3">
        {member.bio ? <p className="text-body text-ink-2">{member.bio}</p> : null}
        {hasLifeBook ? <MemberLifeBookOpenTrigger /> : null}
      </CardContent>
    </Card>
  );
}
