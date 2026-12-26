export type MemorySceneTransitionDirection = "initial" | "forward" | "backward";

export function resolveMemorySceneDirection(
  fromIndex: number,
  toIndex: number,
): MemorySceneTransitionDirection {
  if (toIndex > fromIndex) return "forward";
  if (toIndex < fromIndex) return "backward";
  return "initial";
}
