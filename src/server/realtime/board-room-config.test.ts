import { describe, expect, it } from "vitest";
import { parseBoardRoomConfig } from "./board-room-config";

describe("parseBoardRoomConfig", () => {
  const configured = {
    REALTIME_WORKER_URL: "https://realtime.example.workers.dev/",
    REALTIME_TICKET_SECRET: "t".repeat(32),
    REALTIME_INTERNAL_SECRET: "i".repeat(32),
  };

  it("returns null until all realtime values are configured", () => {
    expect(parseBoardRoomConfig({})).toBeNull();
    expect(
      parseBoardRoomConfig({
        REALTIME_WORKER_URL: configured.REALTIME_WORKER_URL,
        REALTIME_TICKET_SECRET: configured.REALTIME_TICKET_SECRET,
      }),
    ).toBeNull();
    expect(
      parseBoardRoomConfig({
        REALTIME_TICKET_SECRET: configured.REALTIME_TICKET_SECRET,
        REALTIME_INTERNAL_SECRET: configured.REALTIME_INTERNAL_SECRET,
      }),
    ).toBeNull();
  });

  it("normalizes the worker origin and keeps secrets server-side", () => {
    expect(parseBoardRoomConfig(configured)).toEqual({
      workerUrl: "https://realtime.example.workers.dev",
      ticketSecret: configured.REALTIME_TICKET_SECRET,
      internalSecret: configured.REALTIME_INTERNAL_SECRET,
    });
  });
});
