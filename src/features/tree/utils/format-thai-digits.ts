const THAI_DIGITS = ["๐", "๑", "๒", "๓", "๔", "๕", "๖", "๗", "๘", "๙"] as const;

/** Formats a non-negative integer with Thai digits (generation numerals/pips). */
export function formatThaiDigits(value: number): string {
  if (!Number.isInteger(value) || value < 0) return String(value);
  return String(value)
    .split("")
    .map((digit) => THAI_DIGITS[Number(digit)] ?? digit)
    .join("");
}
