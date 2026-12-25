import { MEMBER_GENERATION_LIMITS } from "@/domain/constants/members";
import type { SetGenerationModeInput } from "@/domain/schemas/member";

export type GenerationConflictDetails = {
  computedGeneration: number;
  effectiveGeneration: number;
  overrideValue: number;
};

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1;
}

/** Parses an override generation typed as digits within 1..1,000,000. */
export function parseGenerationOverride(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) return null;
  if (
    parsed < MEMBER_GENERATION_LIMITS.minOverride ||
    parsed > MEMBER_GENERATION_LIMITS.maxOverride
  ) {
    return null;
  }
  return parsed;
}

export function buildOverrideGenerationPayload(
  raw: string,
  expectedTreeRevision: number,
  confirmConflict = false,
): SetGenerationModeInput {
  const value = parseGenerationOverride(raw);
  if (value === null) throw new RangeError("Generation override is invalid");
  return {
    mode: "override",
    overrideValue: value,
    expectedTreeRevision,
    ...(confirmConflict ? { confirmConflict: true } : {}),
  };
}

export function buildComputedGenerationPayload(
  expectedTreeRevision: number,
): SetGenerationModeInput {
  return { mode: "computed", expectedTreeRevision };
}

/** Reads confirmRequired details for an override that disagrees with computed generation. */
export function readGenerationConflictDetails(
  details: Record<string, unknown> | undefined,
): GenerationConflictDetails | null {
  const computedGeneration = details?.computedGeneration;
  const effectiveGeneration = details?.effectiveGeneration;
  const overrideValue = details?.overrideValue;
  if (
    !isPositiveInteger(computedGeneration) ||
    !isPositiveInteger(effectiveGeneration) ||
    !isPositiveInteger(overrideValue)
  ) {
    return null;
  }
  return { computedGeneration, effectiveGeneration, overrideValue };
}
