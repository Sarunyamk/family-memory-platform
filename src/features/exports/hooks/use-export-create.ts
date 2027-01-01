"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { EXPORTS_CONTENT } from "../constants/exports-content";
import type { MyExportView } from "../types";
import { resolveExportErrorMessage } from "../utils/resolve-export-error-message";

export function useExportCreate(params: { onCreate: () => Promise<ApiEnvelope<MyExportView>> }) {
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
      setErrorMessage(resolveExportErrorMessage(envelope.error));
      return;
    }
    if (envelope.data.status === "failed") {
      setErrorMessage(EXPORTS_CONTENT.createFailedMessage);
      return;
    }
    setSuccessMessage(EXPORTS_CONTENT.createSuccessMessage);
  }

  return { pending, errorMessage, successMessage, create };
}
