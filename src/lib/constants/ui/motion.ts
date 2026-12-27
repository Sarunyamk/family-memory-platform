/**
 * @deprecated Legacy compatibility tokens kept for older docs/tests. Runtime
 * components adopt `MOTION_LEVELS` and `MOTION_MOODS` instead.
 */
export const MOTION_DURATIONS = {
  micro: 0.15,
  panel: 0.22,
  page: 0.22,
  branch: 0.7,
  book: 0.5,
  activity: 0.6,
  hint: 0.4,
  check: 0.45,
  mascotIdle: 2.8,
} as const;

/**
 * Motion Levels keep hierarchy predictable: Instant (0–100ms), Micro
 * (100–250ms), Component (200–400ms), Signature (400–800ms), and Cinematic
 * (800–2000ms). Ambient loops are continuous and tracked separately by
 * ambient duration tokens in feature CSS.
 */
export const MOTION_LEVELS = {
  instant: { minMs: 0, maxMs: 100, seconds: 0.08 },
  micro: { minMs: 100, maxMs: 250, seconds: 0.18 },
  component: { minMs: 200, maxMs: 400, seconds: 0.3 },
  signature: { minMs: 400, maxMs: 800, seconds: 0.6 },
  cinematic: { minMs: 800, maxMs: 2000, seconds: 1.2 },
} as const;

export type MotionLevel = keyof typeof MOTION_LEVELS;

/** Motion Mood guides emotional tone without changing functional feedback. */
export const MOTION_MOODS = {
  playful: { label: "สนุกสนาน", seconds: 0.42, ease: "easeOut" },
  celebratory: { label: "เฉลิมฉลอง", seconds: 0.65, ease: "easeOut" },
  calm: { label: "สงบ", seconds: 0.35, ease: "easeInOut" },
  reflective: { label: "ใคร่ครวญ", seconds: 0.9, ease: "easeInOut" },
  neutral: { label: "ปกติ", seconds: 0.22, ease: "easeOut" },
} as const;

export type MotionMood = keyof typeof MOTION_MOODS;

export const MOTION_STAGGER_SECONDS = 0.035;
export const MOTION_ENTRANCE_MAX_INDEX = 12;

export const MOTION_EASING = {
  out: [0.2, 0.8, 0.2, 1] as const,
} as const;

/**
 * @deprecated Legacy spring compatibility tokens. Runtime components express
 * springs inline from `MOTION_LEVELS`/`MOTION_MOODS` durations plus bounce feel.
 */
export const MOTION_SPRINGS = {
  card: { type: "spring", stiffness: 320, damping: 24, mass: 0.8 },
  cardTilt: { stiffness: 220, damping: 22, mass: 0.6 },
  pill: { type: "spring", stiffness: 420, damping: 34 },
  gentle: { type: "spring", stiffness: 150, damping: 20 },
  check: { type: "spring", stiffness: 520, damping: 28 },
} as const;
