export function hashTreeLivingString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function treeLivingUnit(value: string, salt: number): number {
  const mixed = Math.imul(
    hashTreeLivingString(value) ^ Math.imul(salt + 1, 2654435761),
    1597334677,
  );
  return (mixed >>> 0) / 4294967296;
}
