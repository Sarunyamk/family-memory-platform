import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required for seeding");
}

const sql = neon(connectionString);

// Phase 2 foundation starts without synthetic user/family fixtures.
// This verifies connectivity and keeps `prisma db seed` idempotent.
const rows = await sql`SELECT 1 AS ok`;
if (rows[0]?.ok !== 1) throw new Error("Database connectivity check failed");
console.log("Seed check complete: database reachable; no synthetic users inserted.");
