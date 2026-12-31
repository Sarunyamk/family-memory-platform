import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { ACCESS_CONTENT } from "../constants/access-content";
import type { AccessMember, UpdateMemberRolesResult } from "../types";
import type { EditableFamilyRole } from "../utils/resolve-primary-family-role";
import { AccessMemberRoleItem } from "./access-member-role-item";

export function AccessMemberRoleList({
  members,
  authorizationRevision,
  onUpdate,
}: {
  members: readonly AccessMember[];
  authorizationRevision: number;
  onUpdate: (
    userId: string,
    roles: readonly EditableFamilyRole[],
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ACCESS_CONTENT.rolesTitle}</CardTitle>
        <CardDescription>{ACCESS_CONTENT.rolesDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3">
          {members.map((member) => (
            <AccessMemberRoleItem
              key={member.userId}
              member={member}
              authorizationRevision={authorizationRevision}
              onUpdate={onUpdate}
            />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
