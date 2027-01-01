"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";
import type { FamilyExportView } from "../types";
import { resolveFamilyExportErrorMessage } from "../utils/resolve-family-export-error-message";

export function useFamilyExportCreate(params: {
  onCreate: () => Promise<ApiEnvelope<FamilyExportView>>;
}) {
  const { onCreate } = params;
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function create(): Promise<void> {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    const envelope = await onCreate();
    setPending(false);
    if (!envelope.ok) {
      setErrorMessage(resolveFamilyExportErrorMessage(envelope.error));
      return;
    }
    if (envelope.data.status === "failed") {
      setErrorMessage(FAMILY_EXPORTS_CONTENT.createFailedMessage);
      return;
    }
    setSuccessMessage(FAMILY_EXPORTS_CONTENT.createSuccessMessage);
  }

  return { pending, errorMessage, successMessage, create };
}
