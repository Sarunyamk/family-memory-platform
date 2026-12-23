import { defineConfig } from "prisma/config";

// Local development reads `.env.local` first (higher precedence), then `.env`.
// CI can run `prisma generate` without secrets because runtime uses the Neon adapter
// and the config falls back to a placeholder URL for generation only.
for (const envFile of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(envFile);
  } catch {
    // One or both files are optional for generate/build.
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mts",
  },
  datasource: {
    url:
      process.env.DATABASE_URL ?? "postgresql://placeholder:placeholder@localhost:5432/placeholder",
  },
});
