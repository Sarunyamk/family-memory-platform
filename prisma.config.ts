import { defineConfig } from "prisma/config";

// Local development reads `.env.local` via explicit env loading; CI can run
// `prisma generate` with a placeholder URL because runtime uses the Neon adapter.
try {
  process.loadEnvFile(".env.local");
} catch {
  // `.env.local` is optional for generate/build.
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
