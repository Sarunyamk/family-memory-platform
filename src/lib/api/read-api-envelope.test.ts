import { describe, expect, it } from "vitest";
import { readApiEnvelope } from "./read-api-envelope";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("readApiEnvelope", () => {
  it("parses success and error envelopes", async () => {
    const success = await readApiEnvelope<{ familyName: string }>(
      jsonResponse({ ok: true, data: { familyName: "ครอบครัวทดสอบ" }, requestId: "req-1" }),
    );
    expect(success).toEqual({
      ok: true,
      data: { familyName: "ครอบครัวทดสอบ" },
      requestId: "req-1",
    });

    const failure = await readApiEnvelope<never>(
      jsonResponse(
        {
          ok: false,
          error: {
            code: "INVITE_INVALID",
            message: "คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว",
            fieldErrors: [{ field: "activationCode", code: "INVALID" }, { bad: true }],
            retryAfterSeconds: 30,
          },
          requestId: "req-2",
        },
        400,
      ),
    );
    expect(failure).toEqual({
      ok: false,
      error: {
        code: "INVITE_INVALID",
        message: "คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว",
        fieldErrors: [{ field: "activationCode", code: "INVALID" }],
        retryAfterSeconds: 30,
      },
      requestId: "req-2",
    });
  });

  it("falls back to the generic internal error for non-JSON or unknown shapes", async () => {
    const html = await readApiEnvelope<never>(
      new Response("<html>gateway error</html>", {
        status: 502,
        headers: { "content-type": "text/html" },
      }),
    );
    expect(html).toMatchObject({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง" },
    });

    const unknown = await readApiEnvelope<never>(jsonResponse({ ok: false, error: "nope" }, 500));
    expect(unknown).toMatchObject({ ok: false, error: { code: "INTERNAL_ERROR" } });

    const statusOnly = await readApiEnvelope<never>(jsonResponse({ error: "oops" }, 401));
    expect(statusOnly).toMatchObject({ ok: false, error: { code: "INTERNAL_ERROR" } });
  });
});
