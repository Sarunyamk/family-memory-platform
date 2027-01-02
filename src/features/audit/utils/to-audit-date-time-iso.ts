import { getAuditDateTimeParts } from "./get-audit-date-time-parts";

const LOCAL_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

function getTimeZoneOffsetMs(epochMs: number, timeZone: string): number {
  const parts = getAuditDateTimeParts(epochMs, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - Math.floor(epochMs / 1000) * 1000;
}

function zonedLocalToEpochMs(match: RegExpExecArray, timeZone: string): number | null {
  const year = Number(match[1] ?? 0);
  const month = Number(match[2] ?? 0);
  const day = Number(match[3] ?? 0);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  const second = Number(match[6] ?? 0);
  const guess = Date.UTC(year, month - 1, day, hour, minute, second);
  const utcCheck = new Date(guess);
  const calendarValid =
    utcCheck.getUTCFullYear() === year &&
    utcCheck.getUTCMonth() === month - 1 &&
    utcCheck.getUTCDate() === day &&
    utcCheck.getUTCHours() === hour &&
    utcCheck.getUTCMinutes() === minute &&
    utcCheck.getUTCSeconds() === second;
  if (!calendarValid) return null;
  try {
    const firstOffset = getTimeZoneOffsetMs(guess, timeZone);
    let epochMs = guess - firstOffset;
    const secondOffset = getTimeZoneOffsetMs(epochMs, timeZone);
    if (secondOffset !== firstOffset) epochMs = guess - secondOffset;
    const resolved = getAuditDateTimeParts(epochMs, timeZone);
    const matches =
      resolved.year === year &&
      resolved.month === month &&
      resolved.day === day &&
      resolved.hour === hour &&
      resolved.minute === minute &&
      resolved.second === second;
    return matches ? epochMs : null;
  } catch {
    return null;
  }
}

export function toAuditDateTimeIso(value: string, timeZone: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) return "";
  const localMatch = LOCAL_DATE_TIME_PATTERN.exec(trimmed);
  if (localMatch) {
    const epochMs = zonedLocalToEpochMs(localMatch, timeZone);
    return epochMs === null ? trimmed : new Date(epochMs).toISOString();
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? trimmed : parsed.toISOString();
}
