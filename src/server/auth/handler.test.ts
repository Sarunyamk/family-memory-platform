import { describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { handleAuthRequest } from "./handler";

describe("handleAuthRequest", () => {
  it("uses a caller-supplied requestId in auth error envelopes", async () => {
    const response = await handleAuthRequest(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      }),
      "req-auth-shared",
    );
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      ok: false,
      requestId: "req-auth-shared",
      error: { code: API_ERROR_CODES.notFound },
    });
  });
});
