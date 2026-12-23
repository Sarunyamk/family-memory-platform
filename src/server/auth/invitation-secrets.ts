import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { AUTH_POLICY } from "@/domain/constants/auth";

export type InvitationSecrets = {
  invitationId: string;
  linkToken: string;
  activationCode: string;
  tokenHash: string;
  activationCodeHash: string;
};

export function hashInvitationToken(linkToken: string): string {
  return createHash("sha256").update(`invite-token:${linkToken}`, "utf8").digest("hex");
}

export function hashInvitationActivationCode(
  secret: string,
  invitationId: string,
  activationCode: string,
): string {
  return createHmac("sha256", secret)
    .update(`invite-code:${invitationId}:${activationCode}`, "utf8")
    .digest("hex");
}

export function verifyInvitationActivationCode(
  secret: string,
  invitationId: string,
  activationCode: string,
  expectedHash: string,
): boolean {
  const actual = Buffer.from(
    hashInvitationActivationCode(secret, invitationId, activationCode),
    "hex",
  );
  let expected: Buffer;
  try {
    expected = Buffer.from(expectedHash, "hex");
  } catch {
    return false;
  }
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

/**
 * Creates a single-use invitation secret pair. Only hashes are stored; the
 * link token and 6-digit activation code are returned to the caller once.
 */
export function createInvitationSecrets(secret: string): InvitationSecrets {
  const invitationId = randomUUID();
  const linkToken = randomBytes(AUTH_POLICY.inviteTokenBytes).toString("base64url");
  const activationCode = randomInt(0, 10 ** AUTH_POLICY.activationCodeDigits)
    .toString()
    .padStart(AUTH_POLICY.activationCodeDigits, "0");

  return {
    invitationId,
    linkToken,
    activationCode,
    tokenHash: hashInvitationToken(linkToken),
    activationCodeHash: hashInvitationActivationCode(secret, invitationId, activationCode),
  };
}
