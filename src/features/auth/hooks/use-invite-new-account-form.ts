"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  inviteNewAccountSchema,
  type InviteNewAccountValues,
} from "../schemas/invite-new-account-schema";
import type { InvitationRedemptionData } from "../types";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { mapFieldErrors } from "../utils/map-field-errors";
import { requestInvitationRedeem } from "../utils/request-invitation-redeem";
import { resolvePassphraseErrorMessage } from "../utils/resolve-passphrase-error-message";

export function useInviteNewAccountForm(params: {
  token: string;
  activationCode: string;
  onAccepted: (result: InvitationRedemptionData) => void;
}) {
  const { token, activationCode, onAccepted } = params;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteNewAccountValues>({
    resolver: zodResolver(inviteNewAccountSchema),
    defaultValues: { newPassphrase: "", confirmPassphrase: "" },
  });

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    const result = await requestInvitationRedeem({
      token,
      activationCode,
      accept: true,
      newPassphrase: values.newPassphrase,
    });
    if (result.ok) {
      onAccepted(result.data);
      return;
    }

    const fieldErrors = mapFieldErrors(result.error.fieldErrors);
    const newPassphraseMessage = resolvePassphraseErrorMessage(fieldErrors.newPassphrase);
    if (newPassphraseMessage) {
      setError("newPassphrase", { type: "server", message: newPassphraseMessage });
      return;
    }
    setSubmitError(formatApiErrorNotice(result.error));
  });

  return { register, errors, isSubmitting, submitError, submit };
}
