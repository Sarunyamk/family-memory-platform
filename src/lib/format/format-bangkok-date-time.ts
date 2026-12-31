const BANGKOK_DATE_TIME_FORMATTER = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

export function formatBangkokDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return BANGKOK_DATE_TIME_FORMATTER.format(date);
}
