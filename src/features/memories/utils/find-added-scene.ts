export function findAddedScene<T extends { sceneId: string }>(
  previous: ReadonlyArray<T>,
  next: ReadonlyArray<T>,
): T | null {
  const previousIds = new Set(previous.map((scene) => scene.sceneId));
  return next.find((scene) => !previousIds.has(scene.sceneId)) ?? null;
}
