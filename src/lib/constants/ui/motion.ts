export const MOTION_DURATIONS = {
  micro: 0.15,
  panel: 0.22,
  activity: 0.6,
  hint: 0.4,
  check: 0.45,
  mascotIdle: 2.8,
} as const;

export const MOTION_STAGGER_SECONDS = 0.035;
export const MOTION_ENTRANCE_MAX_INDEX = 12;

export const MOTION_EASING = {
  out: [0.2, 0.8, 0.2, 1] as const,
} as const;

export const MOTION_SPRINGS = {
  card: { type: "spring", stiffness: 320, damping: 24, mass: 0.8 },
  cardTilt: { stiffness: 220, damping: 22, mass: 0.6 },
  pill: { type: "spring", stiffness: 420, damping: 34 },
  gentle: { type: "spring", stiffness: 150, damping: 20 },
  check: { type: "spring", stiffness: 520, damping: 28 },
} as const;
