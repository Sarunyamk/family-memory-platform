import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  it("returns a healthy JSON response", async () => {
    const response = GET();
    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      ok: boolean;
      service: string;
      time: string;
    };
    expect(body.ok).toBe(true);
    expect(body.service).toBe("family-memory-platform");
    expect(Number.isNaN(Date.parse(body.time))).toBe(false);
  });
});
