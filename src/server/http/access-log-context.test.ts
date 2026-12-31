import { describe, expect, it } from "vitest";
import {
  getAccessLogActorId,
  runWithAccessLogContext,
  setAccessLogActorId,
} from "./access-log-context";

describe("access-log context", () => {
  it("stores the actor id only inside an active request context", async () => {
    expect(getAccessLogActorId()).toBeUndefined();
    setAccessLogActorId("ignored-outside");
    expect(getAccessLogActorId()).toBeUndefined();
    const actorId = await runWithAccessLogContext(async () => {
      setAccessLogActorId("user-inside");
      return getAccessLogActorId();
    });
    expect(actorId).toBe("user-inside");
    expect(getAccessLogActorId()).toBeUndefined();
  });

  it("isolates concurrent request contexts", async () => {
    let releaseFirst!: () => void;
    let markFirstStarted!: () => void;
    const firstStarted = new Promise<void>((resolve) => {
      markFirstStarted = resolve;
    });
    const gate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const firstRun = runWithAccessLogContext(async () => {
      setAccessLogActorId("user-first");
      markFirstStarted();
      await gate;
      return getAccessLogActorId();
    });
    await firstStarted;
    const secondActor = await runWithAccessLogContext(async () => {
      setAccessLogActorId("user-second");
      return getAccessLogActorId();
    });
    releaseFirst();
    expect(secondActor).toBe("user-second");
    await expect(firstRun).resolves.toBe("user-first");
  });
});
