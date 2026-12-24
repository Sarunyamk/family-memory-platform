export type BirthYearState = {
  birthYear: number | null;
  birthYearUnknown: boolean;
};

export type BirthYearPatch = {
  birthYear?: number | null;
  birthYearUnknown?: boolean;
};

export type BirthYearResolution =
  | { ok: true; state: BirthYearState }
  | { ok: false; field: "birthYear" | "birthYearUnknown"; code: string };

/**
 * Resolves the final birth-year representation so every persisted/returned
 * Member has either a known B.E. year or an explicit unknown marker.
 */
export function resolveBirthYearState(
  current: BirthYearState,
  patch: BirthYearPatch,
): BirthYearResolution {
  let next: BirthYearState;

  if (patch.birthYearUnknown === true) {
    if (typeof patch.birthYear === "number") {
      return { ok: false, field: "birthYearUnknown", code: "CONFLICTS_WITH_BIRTH_YEAR" };
    }
    next = { birthYear: null, birthYearUnknown: true };
  } else if (patch.birthYear !== undefined) {
    if (patch.birthYear === null) {
      return { ok: false, field: "birthYear", code: "REQUIRED_OR_UNKNOWN" };
    }
    next = { birthYear: patch.birthYear, birthYearUnknown: false };
  } else if (patch.birthYearUnknown === false) {
    if (current.birthYear === null) {
      return { ok: false, field: "birthYearUnknown", code: "BIRTH_YEAR_REQUIRED" };
    }
    next = { birthYear: current.birthYear, birthYearUnknown: false };
  } else {
    next = { birthYear: current.birthYear, birthYearUnknown: current.birthYearUnknown };
  }

  if (next.birthYear !== null && next.birthYearUnknown) {
    return { ok: false, field: "birthYearUnknown", code: "CONFLICTS_WITH_BIRTH_YEAR" };
  }
  if (next.birthYear === null && !next.birthYearUnknown) {
    return { ok: false, field: "birthYearUnknown", code: "REQUIRED" };
  }
  return { ok: true, state: next };
}

export function normalizeMemberSearchText(value: string): string {
  return value.trim().normalize("NFC").toLowerCase();
}

export function memberMatchesSearchQuery(
  member: { nickname: string; alias: string | null },
  query: string,
): boolean {
  const normalizedQuery = normalizeMemberSearchText(query.trim());
  if (!normalizedQuery) return true;
  if (normalizeMemberSearchText(member.nickname).includes(normalizedQuery)) return true;
  if (member.alias && normalizeMemberSearchText(member.alias).includes(normalizedQuery)) {
    return true;
  }
  return false;
}
