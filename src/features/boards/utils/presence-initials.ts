/** Short avatar initials for ephemeral presence chips/cursors (display name only). */
export function presenceInitials(displayName: string): string {
  const trimmed = displayName.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = Array.from(parts[0] ?? "")[0] ?? "";
    const second = Array.from(parts[1] ?? "")[0] ?? "";
    const combined = `${first}${second}`.trim();
    return combined ? combined.toUpperCase() : "?";
  }
  const firstChar = Array.from(trimmed)[0] ?? "";
  return firstChar ? firstChar.toUpperCase() : "?";
}
