export type MemoryLikeBloom = {
  nonce: number;
  liked: boolean;
};

/**
 * Advances the bloom nonce only after a Like/Unlike request is confirmed by
 * the server, so the animation can key off a new value instead of playing
 * optimistically.
 */
export function nextMemoryLikeBloom(
  previous: MemoryLikeBloom | null,
  liked: boolean,
): MemoryLikeBloom {
  return {
    liked,
    nonce: (previous?.nonce ?? 0) + 1,
  };
}
