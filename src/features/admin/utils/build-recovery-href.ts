export function buildRecoveryHref(linkToken: string): string {
  return `/recovery?token=${encodeURIComponent(linkToken)}`;
}
