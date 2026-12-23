import { randomUUID } from "node:crypto";
import { Pool, neonConfig, type PoolClient } from "@neondatabase/serverless";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

neonConfig.webSocketConstructor = WebSocket as unknown as typeof WebSocket;

const runDbTests = process.env["RUN_DB_TESTS"] === "1" && Boolean(process.env["DATABASE_URL"]);

describe.runIf(runDbTests)("core schema invariants (integration)", () => {
  let pool: Pool;
  let client: PoolClient;

  beforeAll(async () => {
    const connectionString = process.env["DATABASE_URL"];
    if (!connectionString) throw new Error("DATABASE_URL required");
    pool = new Pool({ connectionString });
    client = await pool.connect();
    await client.query("BEGIN");
  });

  afterAll(async () => {
    try {
      await client.query("ROLLBACK");
    } finally {
      client.release();
      await pool.end();
    }
  });

  async function expectSqlError(sql: string, params: unknown[], pattern: RegExp) {
    await client.query("SAVEPOINT sp_expect_error");
    let error: unknown = null;
    try {
      await client.query(sql, params);
    } catch (caught) {
      error = caught;
    }
    await client.query("ROLLBACK TO SAVEPOINT sp_expect_error");
    expect(error).toBeInstanceOf(Error);
    expect(String((error as Error).message)).toMatch(pattern);
  }

  it("applies defaults and enforces non-empty membership roles and uniqueness", async () => {
    const userId = randomUUID();
    const familyId = randomUUID();

    const user = await client.query<{
      status: string;
      accountRevision: number;
      platformRole: string | null;
    }>(
      `INSERT INTO auth_user (id, name, email, "createdAt", "updatedAt")
       VALUES ($1, 'Test User', $2, now(), now())
       RETURNING status, "accountRevision", "platformRole"`,
      [userId, `schema-${userId}@local.invalid`],
    );
    expect(user.rows[0]).toEqual({ status: "active", accountRevision: 1, platformRole: null });

    const family = await client.query<{ timezone: string; authorizationRevision: number }>(
      `INSERT INTO family (id, name, "createdAt", "updatedAt")
       VALUES ($1, 'Test Family', now(), now())
       RETURNING timezone, "authorizationRevision"`,
      [familyId],
    );
    expect(family.rows[0]).toEqual({ timezone: "Asia/Bangkok", authorizationRevision: 1 });

    await client.query(
      `INSERT INTO membership (id, "familyId", "userId", roles, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, ARRAY['family_owner']::family_role[], now(), now())`,
      [randomUUID(), familyId, userId],
    );

    await expectSqlError(
      `INSERT INTO membership (id, "familyId", "userId", roles, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, ARRAY['family_editor']::family_role[], now(), now())`,
      [randomUUID(), familyId, userId],
      /membership_familyId_userId_key|duplicate key/i,
    );

    await expectSqlError(
      `INSERT INTO membership (id, "familyId", "userId", roles, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, ARRAY[]::family_role[], now(), now())`,
      [randomUUID(), randomUUID(), randomUUID()],
      /membership_roles_non_empty/,
    );
  });

  it("enforces group membership role and capability override scope invariants", async () => {
    const userId = randomUUID();
    const familyId = randomUUID();
    const groupId = randomUUID();

    await client.query(
      `INSERT INTO auth_user (id, name, email, "createdAt", "updatedAt")
       VALUES ($1, 'Cap User', $2, now(), now())`,
      [userId, `cap-${userId}@local.invalid`],
    );
    await client.query(
      `INSERT INTO family (id, name, "createdAt", "updatedAt") VALUES ($1, 'Cap Family', now(), now())`,
      [familyId],
    );
    await client.query(
      `INSERT INTO "group" (id, "familyId", name, "createdAt", "updatedAt")
       VALUES ($1, $2, 'Cap Group', now(), now())`,
      [groupId, familyId],
    );

    await client.query(
      `INSERT INTO group_membership (id, "groupId", "userId", roles, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, ARRAY['group_owner']::group_role[], now(), now())`,
      [randomUUID(), groupId, userId],
    );
    await expectSqlError(
      `INSERT INTO group_membership (id, "groupId", "userId", roles, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, ARRAY[]::group_role[], now(), now())`,
      [randomUUID(), groupId, randomUUID()],
      /group_membership_roles_non_empty/,
    );

    await client.query(
      `INSERT INTO capability_override
         (id, "familyId", "userId", capability, scope, "scopeKey", "groupId", effect, "updatedByUserId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'board.manage_all', 'family', 'family', NULL, 'allow', $3, now(), now())`,
      [randomUUID(), familyId, userId],
    );
    await client.query(
      `INSERT INTO capability_override
         (id, "familyId", "userId", capability, scope, "scopeKey", "groupId", effect, "updatedByUserId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'group.manage', 'group', $4, $5, 'deny', $3, now(), now())`,
      [randomUUID(), familyId, userId, groupId, groupId],
    );

    await expectSqlError(
      `INSERT INTO capability_override
         (id, "familyId", "userId", capability, scope, "scopeKey", "groupId", effect, "updatedByUserId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'audit.read', 'family', 'family', $4, 'allow', $3, now(), now())`,
      [randomUUID(), familyId, userId, groupId],
      /capability_override_scope_check/,
    );
    await expectSqlError(
      `INSERT INTO capability_override
         (id, "familyId", "userId", capability, scope, "scopeKey", "groupId", effect, "updatedByUserId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'export.family', 'group', 'wrong-key', $4, 'allow', $3, now(), now())`,
      [randomUUID(), familyId, userId, groupId],
      /capability_override_scope_check/,
    );
    await expectSqlError(
      `INSERT INTO capability_override
         (id, "familyId", "userId", capability, scope, "scopeKey", "groupId", effect, "updatedByUserId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'board.manage_all', 'family', 'family', NULL, 'deny', $3, now(), now())`,
      [randomUUID(), familyId, userId],
      /capability_override_familyId_userId_capability_scopeKey_key|duplicate key/i,
    );
  });

  it("keeps audit_event and deletion_ledger append-only", async () => {
    const auditId = randomUUID();
    await client.query(
      `INSERT INTO audit_event
         (audit_event_id, "occurredAt", action, "actorUserId", "actorRoleSummary", "familyId", "groupId", "targetType", "targetId", outcome, reason, "requestId", "changeSummary")
       VALUES ($1, now(), 'invite_create', NULL, 'platform_super_admin', NULL, NULL, 'user', $2, 'success', 'integration test', $3, '{"source":"test"}')`,
      [auditId, randomUUID(), randomUUID()],
    );
    await expectSqlError(
      `UPDATE audit_event SET reason = 'changed' WHERE audit_event_id = $1`,
      [auditId],
      /audit_event is append-only/,
    );
    await expectSqlError(
      `DELETE FROM audit_event WHERE audit_event_id = $1`,
      [auditId],
      /audit_event is append-only/,
    );
    const audit = await client.query(`SELECT reason FROM audit_event WHERE audit_event_id = $1`, [
      auditId,
    ]);
    expect(audit.rowCount).toBe(1);
    expect(audit.rows[0]?.reason).toBe("integration test");

    const ledgerId = randomUUID();
    const entityId = randomUUID();
    await client.query(
      `INSERT INTO deletion_ledger (id, "entityType", "entityId", "familyId", "actorUserId", kind, "occurredAt", metadata)
       VALUES ($1, 'board_object', $2, NULL, NULL, 'permanent_delete', now(), '{"test":true}')`,
      [ledgerId, entityId],
    );
    await expectSqlError(
      `UPDATE deletion_ledger SET kind = 'restore' WHERE id = $1`,
      [ledgerId],
      /deletion_ledger is append-only/,
    );
    await expectSqlError(
      `DELETE FROM deletion_ledger WHERE id = $1`,
      [ledgerId],
      /deletion_ledger is append-only/,
    );
    const ledger = await client.query(`SELECT kind FROM deletion_ledger WHERE id = $1`, [ledgerId]);
    expect(ledger.rowCount).toBe(1);
    expect(ledger.rows[0]?.kind).toBe("permanent_delete");
  });
});
