const GRID_CLASS_BY_COUNT: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
};

export function getBottomNavGridClass(itemCount: number): string {
  return GRID_CLASS_BY_COUNT[itemCount] ?? "grid-cols-6";
}
