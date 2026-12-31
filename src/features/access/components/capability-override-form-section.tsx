"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { ACCESS_CONTENT } from "../constants/access-content";
import type {
  AccessGroupOption,
  AccessMember,
  CapabilityOverrideInput,
  SetCapabilityOverrideResult,
} from "../types";
import { CapabilityOverrideForm } from "./capability-override-form";

export function CapabilityOverrideFormSection({
  isSuperAdmin,
  targetOptions,
  groups,
  authorizationRevision,
  onSetOverride,
}: {
  isSuperAdmin: boolean;
  targetOptions: readonly AccessMember[];
  groups: readonly AccessGroupOption[];
  authorizationRevision: number;
  onSetOverride: (
    userId: string,
    input: CapabilityOverrideInput,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<SetCapabilityOverrideResult>>;
}) {
  const [selectedTargetId, setSelectedTargetId] = useState("");
  const target = targetOptions.find((member) => member.userId === selectedTargetId) ?? null;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ACCESS_CONTENT.overrideFormTitle}</CardTitle>
        <CardDescription>{ACCESS_CONTENT.overrideFormDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isSuperAdmin ? null : (
          <p className="text-meta text-muted">{ACCESS_CONTENT.overrideOwnerHiddenNote}</p>
        )}
        {targetOptions.length === 0 ? (
          <p className="text-meta text-muted">{ACCESS_CONTENT.overrideNoTargetsNote}</p>
        ) : (
          <div className="flex max-w-md flex-col gap-1.5">
            <label
              htmlFor="access-override-target"
              className="text-label font-medium text-foreground"
            >
              {ACCESS_CONTENT.overrideTargetLabel}
            </label>
            <select
              id="access-override-target"
              className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
              value={selectedTargetId}
              onChange={(event) => setSelectedTargetId(event.target.value)}
            >
              <option value="">{ACCESS_CONTENT.overrideTargetPlaceholder}</option>
              {targetOptions.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.username ?? member.userId}
                </option>
              ))}
            </select>
          </div>
        )}
        {target ? (
          <CapabilityOverrideForm
            key={target.userId}
            target={target}
            groups={groups}
            authorizationRevision={authorizationRevision}
            onSetOverride={onSetOverride}
          />
        ) : (
          <p className="text-meta text-muted">{ACCESS_CONTENT.overrideTargetPrompt}</p>
        )}
      </CardContent>
    </Card>
  );
}
