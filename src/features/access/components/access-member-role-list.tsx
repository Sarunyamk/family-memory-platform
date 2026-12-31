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
  onAddOwner,
  onRemoveOwner,
}: {
  members: readonly AccessMember[];
  authorizationRevision: number;
  onUpdate: (
    userId: string,
    roles: readonly EditableFamilyRole[],
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
  onAddOwner: (
    userId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
  onRemoveOwner: (userId: string, expectedRevision: number) => Promise<ApiEnvelope<null>>;
}) {
  const ownerCount = members.filter((member) => member.roles.includes("family_owner")).length;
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
              canRemoveOwner={ownerCount > 1}
              onUpdate={onUpdate}
              onAddOwner={onAddOwner}
              onRemoveOwner={onRemoveOwner}
            />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
