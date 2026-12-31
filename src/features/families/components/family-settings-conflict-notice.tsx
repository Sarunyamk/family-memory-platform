"use client";

import { Button } from "@/components/ui/button";
import { FAMILY_SETTINGS_CONTENT } from "../constants/family-settings-content";

export function FamilySettingsConflictNotice({ onReload }: { onReload: () => void }) {
  return (
    <div
      role="alert"
      className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
    >
      <div className="flex flex-col gap-1">
        <p className="font-serif text-label font-semibold text-foreground">
          {FAMILY_SETTINGS_CONTENT.conflictTitle}
        </p>
        <p className="text-meta text-ink-2">{FAMILY_SETTINGS_CONTENT.conflictDescription}</p>
      </div>
      <div>
        <Button type="button" variant="secondary" onClick={onReload}>
          {FAMILY_SETTINGS_CONTENT.conflictReloadLabel}
        </Button>
      </div>
    </div>
  );
}
