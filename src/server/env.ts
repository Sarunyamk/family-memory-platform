import { z } from "zod";

const postgresUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith("postgresql://") || value.startsWith("postgres://"), {
    message: "Must be a PostgreSQL connection URL",
  });

const systemStorageCapBytesSchema = z
  .string()
  .regex(/^(0|[1-9]\d{0,18})$/)
  .refine(
    (value) => {
      try {
        return BigInt(value) <= BigInt(Number.MAX_SAFE_INTEGER);
      } catch {
        return false;
      }
    },
    { message: "Must fit within safe integer byte range" },
  );

const blankOptionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

const blankOptionalHttpUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z
    .string()
    .url()
    .refine((value) => value.startsWith("https://") || value.startsWith("http://"), {
      message: "Must be an HTTP(S) URL",
    })
    .optional(),
);

const blankOptionalSecret = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(32).optional(),
);

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: postgresUrl,
  BETTER_AUTH_SECRET: z.string().min(32),
  // Local `.env` files keep blank R2/backup placeholders before those services
  // are configured; empty means unset (never a credential).
  R2_ACCOUNT_ID: blankOptionalString,
  R2_BUCKET_NAME: z.string().min(3).default("family-memory-platform"),
  R2_ACCESS_KEY_ID: blankOptionalString,
  R2_SECRET_ACCESS_KEY: blankOptionalString,
  R2_BACKUP_PREFIX: z.string().min(1).default("backups/"),
  BACKUP_ENCRYPTION_KEY_BASE64: blankOptionalString,
  // Realtime board room worker (optional until IT-014 wiring is configured).
  REALTIME_WORKER_URL: blankOptionalHttpUrl,
  REALTIME_TICKET_SECRET: blankOptionalSecret,
  REALTIME_INTERNAL_SECRET: blankOptionalSecret,
  // Optional Bearer secret for the internal export artifact cleanup hook.
  EXPORT_CLEANUP_SECRET: blankOptionalSecret,
  FFMPEG_PATH: z.string().min(1).optional(),
  FFPROBE_PATH: z.string().min(1).optional(),
  SYSTEM_STORAGE_CAP_BYTES: systemStorageCapBytesSchema.optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

const mediaToolEnvSchema = z.object({
  FFMPEG_PATH: z.string().min(1).optional(),
  FFPROBE_PATH: z.string().min(1).optional(),
});

export type MediaToolEnv = z.infer<typeof mediaToolEnvSchema>;

const storageEnvSchema = z.object({
  SYSTEM_STORAGE_CAP_BYTES: systemStorageCapBytesSchema.optional(),
});

export type StorageEnv = z.infer<typeof storageEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export type EnvSource = Record<string, string | undefined>;

export function parseServerEnv(source: EnvSource = process.env): ServerEnv {
  const parsed = serverEnvSchema.safeParse(source);
  if (!parsed.success) {
    // Report field paths only: never echo secrets or connection strings into logs.
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join(".") || "env"))];
    throw new Error(`Invalid server environment: ${fields.join(", ")}`);
  }
  return parsed.data;
}

export function parseMediaToolEnv(source: EnvSource = process.env): MediaToolEnv {
  const parsed = mediaToolEnvSchema.safeParse(source);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join(".") || "env"))];
    throw new Error(`Invalid server environment: ${fields.join(", ")}`);
  }
  return parsed.data;
}

export function getMediaToolEnv(): MediaToolEnv {
  return parseMediaToolEnv();
}

export function parseStorageEnv(source: EnvSource = process.env): StorageEnv {
  const parsed = storageEnvSchema.safeParse(source);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join(".") || "env"))];
    throw new Error(`Invalid server environment: ${fields.join(", ")}`);
  }
  return parsed.data;
}

export function getStorageEnv(): StorageEnv {
  return parseStorageEnv();
}

export function getServerEnv(): ServerEnv {
  cachedEnv ??= parseServerEnv();
  return cachedEnv;
}

export function resetServerEnvCacheForTests(): void {
  cachedEnv = null;
}

export function getDatabaseUrl(): string {
  const parsed = postgresUrl.safeParse(process.env.DATABASE_URL ?? process.env["DATABASE_URL"]);
  if (!parsed.success) throw new Error("Invalid server environment: DATABASE_URL");
  return parsed.data;
}
