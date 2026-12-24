export type TreeLifeYearsView = {
  yearsLabel: string;
  isDeceased: boolean;
};

/**
 * Prototype-style life years line: พ.ศ. birth year, optional death year, or an
 * honest unknown-birth label (never guesses age/year).
 */
export function formatTreeLifeYears(member: {
  birthYear: number | null;
  birthYearUnknown: boolean;
  deathYear: number | null;
  lifeStatus: "living" | "deceased" | "unknown";
}): TreeLifeYearsView {
  const isDeceased = member.lifeStatus === "deceased" || member.deathYear !== null;
  const birthLabel =
    member.birthYearUnknown || member.birthYear === null
      ? "ไม่ทราบปีเกิด"
      : `พ.ศ. ${member.birthYear}`;
  const yearsLabel = member.deathYear !== null ? `${birthLabel}–${member.deathYear}` : birthLabel;
  return { yearsLabel, isDeceased };
}
