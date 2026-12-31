"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ACCOUNT_SESSIONS_CONTENT } from "../constants/account-sessions-content";
import type { AccountSessionView } from "../types";
import { requestAccountSessions } from "../utils/request-account-sessions";
import { requestRevokeAccountSession } from "../utils/request-revoke-account-session";

export function useAccountSessions() {
  const [sessions, setSessions] = useState<readonly AccountSessionView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const requestSequence = useRef(0);

  const load = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    setLoadError(null);
    const envelope = await requestAccountSessions();
    if (sequence !== requestSequence.current) return;
    setLoading(false);
    if (!envelope.ok) {
      setLoadError(formatApiErrorNotice(envelope.error));
      return;
    }
    setSessions(envelope.data.sessions);
  }, []);

  useEffect(() => {
    const sequence = ++requestSequence.current;
    void requestAccountSessions().then((envelope) => {
      if (sequence !== requestSequence.current) return;
      setLoading(false);
      if (!envelope.ok) {
        setLoadError(formatApiErrorNotice(envelope.error));
        return;
      }
      setSessions(envelope.data.sessions);
    });
    return () => {
      requestSequence.current += 1;
    };
  }, []);

  async function revoke(sessionId: string): Promise<ApiEnvelope<null>> {
    setNotice(null);
    setRevokeError(null);
    const envelope = await requestRevokeAccountSession(sessionId);
    if (envelope.ok) {
      setSessions((current) => current.filter((session) => session.id !== sessionId));
      setNotice(ACCOUNT_SESSIONS_CONTENT.revokeSuccessMessage);
      return envelope;
    }
    if (envelope.error.code === API_ERROR_CODES.notFoundOrNoAccess) {
      setSessions((current) => current.filter((session) => session.id !== sessionId));
      setNotice(ACCOUNT_SESSIONS_CONTENT.notFoundMessage);
      return envelope;
    }
    setRevokeError(
      envelope.error.code === API_ERROR_CODES.unauthenticated
        ? ACCOUNT_SESSIONS_CONTENT.sessionExpiredMessage
        : formatApiErrorNotice(envelope.error),
    );
    return envelope;
  }

  return { sessions, loading, loadError, notice, revokeError, load, revoke };
}
