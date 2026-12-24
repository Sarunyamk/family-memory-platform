import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { INVITE_CONTENT } from "../constants/invite-content";
import type { InvitationInspectionData } from "../types";

export type InviteDetailsCardProps = {
  inspection: InvitationInspectionData;
  children: ReactNode;
};

export function InviteDetailsCard({ inspection, children }: InviteDetailsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{INVITE_CONTENT.details.cardTitle}</CardTitle>
        <CardDescription>{INVITE_CONTENT.details.cardDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body">
          <dt className="font-medium text-muted">{INVITE_CONTENT.details.familyLabel}</dt>
          <dd className="text-foreground">{inspection.familyName}</dd>
          <dt className="font-medium text-muted">{INVITE_CONTENT.details.memberLabel}</dt>
          <dd className="text-foreground">
            {inspection.memberNickname ?? INVITE_CONTENT.details.memberMissingLabel}
          </dd>
          <dt className="font-medium text-muted">{INVITE_CONTENT.details.rolesLabel}</dt>
          <dd>
            <ul className="flex flex-wrap gap-2">
              {inspection.roleLabelsToGrant.map((roleLabel) => (
                <li key={roleLabel}>
                  <Badge tone="primary">{roleLabel}</Badge>
                </li>
              ))}
            </ul>
          </dd>
        </dl>
        <p className="rounded-md bg-primary-soft/70 px-3 py-2 text-meta text-primary">
          {inspection.accountMode === "new"
            ? INVITE_CONTENT.details.newAccountNote
            : INVITE_CONTENT.details.existingAccountNote}
        </p>
        {children}
      </CardContent>
    </Card>
  );
}
