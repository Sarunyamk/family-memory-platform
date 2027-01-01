import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { resolveFamilyRoleLabel } from "@/lib/labels/resolve-family-role-label";
import type { ViewerFamilyContext } from "@/server/families/viewer-context";
import { FAMILY_CONTENT } from "../constants/family-content";
import { canExportFamilyData } from "../utils/can-export-family-data";
import { canHelpFamilyPrivacyRequests } from "../utils/can-help-family-privacy-requests";

export function FamilyCard({
  family,
  canManage = false,
}: {
  family: ViewerFamilyContext;
  canManage?: boolean;
}) {
  const roleLabels = family.roles.map(resolveFamilyRoleLabel);
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>{family.name}</CardTitle>
        <CardDescription>
          {FAMILY_CONTENT.familyTimezonePrefix} {family.timezone}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2">
        {roleLabels.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="บทบาทในครอบครัว">
            {roleLabels.map((label) => (
              <li key={label}>
                <Badge tone="primary">{label}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-meta text-muted">{FAMILY_CONTENT.familyNoRoleLabel}</p>
        )}
      </CardContent>
      <CardFooter className="flex-wrap">
        <ButtonLink href={`/families/${family.id}/members`} variant="secondary">
          {FAMILY_CONTENT.familyMembersLinkLabel}
        </ButtonLink>
        <ButtonLink href={`/families/${family.id}/tree`} variant="primary">
          {FAMILY_CONTENT.familyTreeLinkLabel}
        </ButtonLink>
        <ButtonLink href={`/families/${family.id}/memories`} variant="secondary">
          {FAMILY_CONTENT.familyMemoriesLinkLabel}
        </ButtonLink>
        <ButtonLink href={`/families/${family.id}/life-books`} variant="secondary">
          {FAMILY_CONTENT.familyLifeBooksLinkLabel}
        </ButtonLink>
        <ButtonLink href={`/families/${family.id}/boards`} variant="secondary">
          {FAMILY_CONTENT.familyBoardsLinkLabel}
        </ButtonLink>
        <ButtonLink href={`/families/${family.id}/media`} variant="ghost">
          {FAMILY_CONTENT.familyMediaLinkLabel}
        </ButtonLink>
        <ButtonLink href={`/families/${family.id}/groups`} variant="ghost">
          {FAMILY_CONTENT.familyGroupsLinkLabel}
        </ButtonLink>
        <ButtonLink href={`/families/${family.id}/quotas`} variant="ghost">
          {FAMILY_CONTENT.familyQuotasLinkLabel}
        </ButtonLink>
        {canHelpFamilyPrivacyRequests(family.roles) ? (
          <ButtonLink href={`/families/${family.id}/privacy-requests`} variant="ghost">
            {FAMILY_CONTENT.familyPrivacyRequestsLinkLabel}
          </ButtonLink>
        ) : null}
        {canExportFamilyData(family) ? (
          <ButtonLink href={`/families/${family.id}/exports`} variant="ghost">
            {FAMILY_CONTENT.familyExportsLinkLabel}
          </ButtonLink>
        ) : null}
        {canManage ? (
          <>
            <ButtonLink href={`/families/${family.id}/settings`} variant="ghost">
              {FAMILY_CONTENT.familySettingsLinkLabel}
            </ButtonLink>
            <ButtonLink href={`/families/${family.id}/access`} variant="ghost">
              {FAMILY_CONTENT.familyAccessLinkLabel}
            </ButtonLink>
            <ButtonLink href={`/families/${family.id}/invitations`} variant="ghost">
              {FAMILY_CONTENT.familyInvitationsLinkLabel}
            </ButtonLink>
            <ButtonLink href={`/families/${family.id}/audit`} variant="ghost">
              {FAMILY_CONTENT.familyAuditLinkLabel}
            </ButtonLink>
          </>
        ) : null}
      </CardFooter>
    </Card>
  );
}
