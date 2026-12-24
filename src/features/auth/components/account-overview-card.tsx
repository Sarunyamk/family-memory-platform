import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ViewerContext } from "@/server/families/viewer-context";
import { ACCOUNT_CONTENT } from "../constants/account-content";
import { resolvePlatformRoleLabel } from "../utils/resolve-platform-role-label";
import { SignOutButton } from "./sign-out-button";

export type AccountOverviewCardProps = {
  viewer: ViewerContext;
  displayName: string;
};

export function AccountOverviewCard({ viewer, displayName }: AccountOverviewCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle as="h2">ข้อมูลบัญชี</CardTitle>
          <Badge tone="primary">{resolvePlatformRoleLabel(viewer.user.platformRole)}</Badge>
        </div>
        <CardDescription>{ACCOUNT_CONTENT.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body">
          <dt className="font-medium text-muted">{ACCOUNT_CONTENT.usernameLabel}</dt>
          <dd className="text-foreground">{viewer.user.username ?? "-"}</dd>
          <dt className="font-medium text-muted">{ACCOUNT_CONTENT.displayNameLabel}</dt>
          <dd className="text-foreground">{displayName}</dd>
        </dl>
      </CardContent>
      <CardFooter>
        <SignOutButton />
      </CardFooter>
    </Card>
  );
}
