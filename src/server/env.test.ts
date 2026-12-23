import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

const validEnv = {
  NODE_ENV: "test",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgresql://user:pass@example.test:5432/app?sslmode=require",
  BETTER_AUTH_SECRET: "s".repeat(32),
};

describe("parseServerEnv", () => {
  it("parses required values and applies safe defaults", () => {
    const parsed = parseServerEnv({
      DATABASE_URL: validEnv.DATABASE_URL,
      BETTER_AUTH_SECRET: validEnv.BETTER_AUTH_SECRET,
    });
    expect(parsed.NODE_ENV).toBe("development");
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(parsed.R2_BUCKET_NAME).toBe("family-memory-platform");
    expect(parsed.R2_BACKUP_PREFIX).toBe("backups/");
  });

  it("rejects missing or short secrets without echoing their values", () => {
    const leakedValue = "short-secret-value";
    expect(() => parseServerEnv({ ...validEnv, BETTER_AUTH_SECRET: leakedValue })).toThrowError(
      "Invalid server environment: BETTER_AUTH_SECRET",
    );

    try {
      parseServerEnv({ ...validEnv, BETTER_AUTH_SECRET: leakedValue });
    } catch (error) {
      expect(String(error)).not.toContain(leakedValue);
    }
  });

  it("rejects non-PostgreSQL database URLs", () => {
    expect(() =>
      parseServerEnv({ ...validEnv, DATABASE_URL: "mysql://user:pass@example.test/app" }),
    ).toThrowError("Invalid server environment: DATABASE_URL");
  });
});
