"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { INVITE_CONTENT } from "../constants/invite-content";
import {
  inviteInspectFormSchema,
  type InviteInspectFormValues,
} from "../schemas/invite-inspect-form-schema";
import type { InviteInspectionPayload } from "../types";
import { extractInvitationToken } from "../utils/extract-invitation-token";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { requestInvitationInspect } from "../utils/request-invitation-inspect";

export function useInviteInspectForm(params: {
  initialToken: string | null;
  onInspected: (payload: InviteInspectionPayload) => void;
}) {
  const { initialToken, onInspected } = params;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [manualLink, setManualLink] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<InviteInspectFormValues>({
    resolver: zodResolver(inviteInspectFormSchema),
    defaultValues: { inviteLink: initialToken ?? "", activationCode: "" },
  });

  const hasPrefilledLink = Boolean(initialToken) && !manualLink;

  function useAnotherLink(): void {
    setManualLink(true);
    setSubmitError(null);
    setValue("inviteLink", "");
  }

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    const token = extractInvitationToken(values.inviteLink);
    if (!token) {
      setSubmitError(INVITE_CONTENT.inspect.validation.linkInvalid);
      return;
    }

    const result = await requestInvitationInspect({
      token,
      activationCode: values.activationCode,
    });
    if (!result.ok) {
      setSubmitError(formatApiErrorNotice(result.error));
      return;
    }

    onInspected({
      token,
      activationCode: values.activationCode,
      inspection: result.data,
    });
  });

  return {
    register,
    errors,
    isSubmitting,
    submitError,
    hasPrefilledLink,
    useAnotherLink,
    submit,
  };
}
