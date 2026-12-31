import { AsyncLocalStorage } from "node:async_hooks";

type AccessLogContext = {
  actorId?: string;
};

const accessLogStorage = new AsyncLocalStorage<AccessLogContext>();

/** Runs one API request inside an isolated access-log context. */
export function runWithAccessLogContext<T>(handler: () => Promise<T>): Promise<T> {
  return accessLogStorage.run({}, handler);
}

/** Records the authenticated actor for the current request access log, if any. */
export function setAccessLogActorId(actorId: string): void {
  const context = accessLogStorage.getStore();
  if (!context || actorId.length === 0) return;
  context.actorId = actorId;
}

export function getAccessLogActorId(): string | undefined {
  return accessLogStorage.getStore()?.actorId;
}
