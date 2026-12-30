import { AUTH_BASE_PATH } from "@/lib/constants/auth";
import { getCurrentUserSessionFromHeaders } from "@/server/auth/current-session";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import {
  revokeBoardRoomConnectionsForSession,
  revokeBoardRoomConnectionsForUser,
} from "@/server/realtime/revoke-board-room-access";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleAuthRequest(request);
}

export async function POST(request: Request) {
  const pathname = new URL(request.url).pathname;
  const isSignOut = pathname === `${AUTH_BASE_PATH}/sign-out`;
  const isSessionRevoke =
    pathname === `${AUTH_BASE_PATH}/revoke-session` ||
    pathname === `${AUTH_BASE_PATH}/revoke-sessions`;
  const isPasswordChange = pathname === `${AUTH_BASE_PATH}/change-password`;
  const needsPreSession = isSignOut || isSessionRevoke || isPasswordChange;
  const preSession = needsPreSession
    ? await getCurrentUserSessionFromHeaders(request.headers).catch(() => null)
    : null;
  const response = await handleAuthRequest(request);
  if (preSession && response.ok) {
    if (isSignOut) {
      await revokeBoardRoomConnectionsForSession({
        db: getPrisma(),
        userId: preSession.user.id,
        sessionId: preSession.session.id,
        reason: "signed_out",
      });
    } else if (isSessionRevoke) {
      await revokeBoardRoomConnectionsForUser({
        db: getPrisma(),
        userId: preSession.user.id,
        reason: "sessions_revoked",
      });
    } else if (isPasswordChange) {
      await revokeBoardRoomConnectionsForUser({
        db: getPrisma(),
        userId: preSession.user.id,
        reason: "password_changed",
      });
    }
  }
  return response;
}
