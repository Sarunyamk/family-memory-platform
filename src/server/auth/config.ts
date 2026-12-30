import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_POLICY, AUTH_RATE_LIMITS, AUTH_SESSION_POLICY } from "@/domain/constants/auth";
import { AUTH_BASE_PATH, AUTH_COOKIE_NAME } from "@/lib/constants/auth";
import { getPrisma } from "@/server/db/prisma";
import { getServerEnv } from "@/server/env";
import { resolveAuthCookiePolicy } from "./auth-cookie-policy";
import { initializeSessionPolicy } from "./session-policy-store";

export function createAuth(db: PrismaClient = getPrisma()) {
  const env = getServerEnv();
  const cookiePolicy = resolveAuthCookiePolicy(env.NEXT_PUBLIC_APP_URL);

  return betterAuth({
    baseURL: env.NEXT_PUBLIC_APP_URL,
    basePath: AUTH_BASE_PATH,
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(db, { provider: "postgresql" }),
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: cookiePolicy.useSecureCookies,
      defaultCookieAttributes: cookiePolicy.defaultCookieAttributes,
      cookies: { session_token: { name: AUTH_COOKIE_NAME } },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: AUTH_POLICY.passphraseMinLength,
      // Better Auth measures UTF-16 code units; domain validation enforces the
      // 128 Unicode code point (NFC) limit and this leaves room for surrogates.
      maxPasswordLength: AUTH_POLICY.passphraseMaxLength * 2,
      requireEmailVerification: false,
    },
    plugins: [
      username({
        minUsernameLength: AUTH_POLICY.usernameMinLength,
        maxUsernameLength: AUTH_POLICY.usernameMaxLength,
        usernameNormalization: false,
        immutableUsername: true,
      }),
    ],
    session: {
      expiresIn: Math.floor(AUTH_SESSION_POLICY.remembered.absoluteMs / 1000),
      updateAge: Math.floor(AUTH_SESSION_POLICY.remembered.idleMs / 1000),
      freshAge: AUTH_POLICY.reauthWindowSeconds,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "rateLimit",
      window: AUTH_RATE_LIMITS.global.windowSeconds,
      max: AUTH_RATE_LIMITS.global.max,
      customRules: {
        "/sign-in/username": {
          window: AUTH_RATE_LIMITS.loginUsername.windowSeconds,
          max: AUTH_RATE_LIMITS.loginUsername.max,
        },
        "/change-password": {
          window: AUTH_RATE_LIMITS.changePassword.windowSeconds,
          max: AUTH_RATE_LIMITS.changePassword.max,
        },
      },
    },
    trustedOrigins: [env.NEXT_PUBLIC_APP_URL],
    databaseHooks: {
      session: {
        create: {
          after: async (session) => {
            await initializeSessionPolicy(db, {
              id: session.id,
              createdAt: session.createdAt,
              expiresAt: session.expiresAt,
            });
          },
        },
      },
    },
  });
}

let cachedAuth: ReturnType<typeof createAuth> | null = null;

export function getAuth(): ReturnType<typeof createAuth> {
  cachedAuth ??= createAuth();
  return cachedAuth;
}

export function resetAuthCacheForTests(): void {
  cachedAuth = null;
}
