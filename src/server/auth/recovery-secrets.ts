import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { AUTH_POLICY } from "@/domain/constants/auth";

export type RecoverySecrets = {
  recoveryId: string;
  linkToken: string;
  activationCode: string;
  tokenHash: string;
  codeHash: string;
};

export function hashRecoveryToken(linkToken: string): string {
  return createHash("sha256").update(`recovery-token:${linkToken}`, "utf8").digest("hex");
}

export function hashRecoveryActivationCode(
  secret: string,
  recoveryId: string,
  activationCode: string,
): string {
  return createHmac("sha256", secret)
    .update(`recovery-code:${recoveryId}:${activationCode}`, "utf8")
    .digest("hex");
}

export function verifyRecoveryActivationCode(
  secret: string,
  recoveryId: string,
  activationCode: string,
  expectedHash: string,
): boolean {
  const actual = Buffer.from(hashRecoveryActivationCode(secret, recoveryId, activationCode), "hex");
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
 * Creates a single-use recovery link token (32 random bytes) and 6-digit
 * activation code. Only hashes are persisted; plaintext is returned once.
 */
export function createRecoverySecrets(secret: string): RecoverySecrets {
  const recoveryId = randomUUID();
  const linkToken = randomBytes(AUTH_POLICY.inviteTokenBytes).toString("base64url");
  const activationCode = randomInt(0, 10 ** AUTH_POLICY.activationCodeDigits)
    .toString()
    .padStart(AUTH_POLICY.activationCodeDigits, "0");

  return {
    recoveryId,
    linkToken,
    activationCode,
    tokenHash: hashRecoveryToken(linkToken),
    codeHash: hashRecoveryActivationCode(secret, recoveryId, activationCode),
  };
}
