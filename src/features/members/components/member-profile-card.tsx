import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MemberCardView } from "../types";
import { MemberAvatar } from "./member-avatar";

export type MemberProfileCardProps = {
  member: MemberCardView;
  familyId: string;
  footer?: ReactNode;
};

export function MemberProfileCard({ member, familyId, footer }: MemberProfileCardProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex items-start gap-3">
          <MemberAvatar
            familyId={familyId}
            image={member.displayImage}
            initial={member.initial}
            nickname={member.nickname}
            size="md"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{member.nickname}</CardTitle>
              <Badge tone={member.lifeStatusTone}>{member.lifeStatusLabel}</Badge>
            </div>
            {member.alias ? <CardDescription>ฉายา: {member.alias}</CardDescription> : null}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge tone={member.generationTone}>{member.generationLabel}</Badge>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-meta">
          {member.details.map((detail) => (
            <div key={detail.label} className="contents">
              <dt className="font-medium text-muted">{detail.label}</dt>
              <dd className="text-foreground">{detail.value}</dd>
            </div>
          ))}
        </dl>
        {member.bio ? <p className="text-body text-ink-2">{member.bio}</p> : null}
      </CardContent>
      <CardFooter className="justify-between">
        <span className="text-meta text-muted">{member.ownerLabel}</span>
        {footer}
      </CardFooter>
    </Card>
  );
}
