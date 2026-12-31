import { buildInviteHref } from "@/features/auth/utils/build-invite-href";

/** Client-only display URL for a newly issued invitation link token. */
export function buildIssuedInviteUrl(linkToken: string): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}${buildInviteHref(linkToken)}`;
}
