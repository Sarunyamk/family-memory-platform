export type AuthCookiePolicy = {
  useSecureCookies: boolean;
  defaultCookieAttributes: {
    httpOnly: true;
    sameSite: "lax";
    secure: boolean;
    path: "/";
  };
};

/**
 * Explicit session cookie flags: HttpOnly + SameSite=Lax + Path=/ everywhere,
 * plus Secure (and Better Auth's __Secure- cookie prefix) on HTTPS origins.
 */
export function resolveAuthCookiePolicy(appUrl: string): AuthCookiePolicy {
  const useSecureCookies = appUrl.startsWith("https://");
  return {
    useSecureCookies,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: useSecureCookies,
      path: "/",
    },
  };
}
