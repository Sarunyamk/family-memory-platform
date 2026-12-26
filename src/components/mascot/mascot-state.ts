import type { TargetAndTransition, Transition } from "motion/react";

export const ATTEE_MASCOT_STATES = [
  "welcome",
  "idle",
  "longIdle",
  "searching",
  "loading",
  "uploading",
  "saving",
  "success",
  "error",
  "empty",
  "birthday",
  "memoryFound",
  "timeCapsule",
  "goodbye",
] as const;

export type AtteeMascotState = (typeof ATTEE_MASCOT_STATES)[number];

/** Inactivity delay before an idle mascot drifts into longIdle (zzz). */
export const ATTEE_MASCOT_LONG_IDLE_MS = 20000;

export type AtteeMascotAccessory =
  | "wave"
  | "magnifier"
  | "watering"
  | "photo"
  | "book"
  | "sparkles"
  | "question"
  | "point"
  | "cake"
  | "gift"
  | "zzz"
  | null;

export type AtteeMascotBehavior = {
  animate: TargetAndTransition;
  transition: Transition;
  accessory: AtteeMascotAccessory;
};

/**
 * Central Mascot Behavior System. Every screen passes a semantic state instead
 * of inventing its own Attee animation; reduced-motion and offscreen pausing
 * are handled by AtteeMascot/useAmbientActive.
 */
export const ATTEE_MASCOT_BEHAVIORS: Record<AtteeMascotState, AtteeMascotBehavior> = {
  welcome: {
    animate: { y: [0, -8, 0], rotate: [0, -4, 4, -2, 0] },
    transition: { duration: 1.1, repeat: Infinity, repeatDelay: 1.6, ease: "easeInOut" },
    accessory: "wave",
  },
  idle: {
    animate: {
      y: [0, -3, 0],
      rotate: [0, -0.8, 0.8, 0],
      scaleY: [1, 1.012, 1],
    },
    transition: { duration: 4.4, repeat: Infinity, ease: "easeInOut" },
    accessory: null,
  },
  longIdle: {
    animate: { y: [0, 3, 0], rotate: [0, 2, 0], scaleY: [1, 0.985, 1] },
    transition: { duration: 6, repeat: Infinity, ease: "easeInOut" },
    accessory: "zzz",
  },
  searching: {
    animate: { rotate: [-3, 2, -3], y: [0, -2, 0] },
    transition: { duration: 1.9, repeat: Infinity, ease: "easeInOut" },
    accessory: "magnifier",
  },
  loading: {
    animate: { rotate: [0, -2, 2, 0], y: [0, -4, 0] },
    transition: { duration: 2.3, repeat: Infinity, ease: "easeInOut" },
    accessory: "watering",
  },
  uploading: {
    animate: { x: [0, 6, 0], rotate: [0, 2, 0] },
    transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
    accessory: "photo",
  },
  saving: {
    animate: { rotate: [-1.2, 1.2, -1.2], y: [0, -1, 0] },
    transition: { duration: 2.8, repeat: Infinity, ease: "easeInOut" },
    accessory: "book",
  },
  success: {
    animate: { y: [0, -22, 0], scale: [1, 1.06, 1] },
    transition: { duration: 0.65, repeat: 1, ease: "easeOut" },
    accessory: "sparkles",
  },
  error: {
    animate: { rotate: [-6, 4, -3, 0], y: [0, -2, 0] },
    transition: { duration: 0.7, repeat: 1, ease: "easeInOut" },
    accessory: "question",
  },
  empty: {
    animate: { x: [0, 5, 0], rotate: [0, 2, 0] },
    transition: { duration: 2.6, repeat: Infinity, ease: "easeInOut" },
    accessory: "point",
  },
  birthday: {
    animate: { y: [0, -8, 0], rotate: [0, -3, 3, 0] },
    transition: { duration: 1.4, repeat: 2, ease: "easeInOut" },
    accessory: "cake",
  },
  memoryFound: {
    animate: { scale: [1, 1.05, 1], y: [0, -6, 0] },
    transition: { duration: 1.6, repeat: 2, ease: "easeInOut" },
    accessory: "photo",
  },
  timeCapsule: {
    animate: { rotate: [0, -2, 2, 0], scale: [1, 1.03, 1] },
    transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
    accessory: "gift",
  },
  goodbye: {
    animate: { rotate: [0, -5, 5, 0], y: [0, -5, 0] },
    transition: { duration: 1.3, repeat: Infinity, repeatDelay: 1.8, ease: "easeInOut" },
    accessory: "wave",
  },
};

export const ATTEE_MASCOT_DEFAULT_LABELS: Partial<Record<AtteeMascotState, string>> = {
  welcome: "อาตี๋กำลังโบกมือทักทาย",
  idle: "อาตี๋กำลังพักหายใจ",
  longIdle: "อาตี๋กำลังนั่งพักผ่อน",
  searching: "อาตี๋ถือแว่นขยายกำลังค้นหา",
  loading: "อาตี๋กำลังรดน้ำต้นอ่อน",
  uploading: "อาตี๋กำลังเก็บรูปภาพ",
  saving: "อาตี๋กำลังตั้งใจเขียนบันทึก",
  success: "อาตี๋ดีใจที่บันทึกสำเร็จ",
  error: "อาตี๋กำลังช่วยตรวจสอบข้อผิดพลาด",
  empty: "อาตี๋ชี้ไปยังจุดเริ่มต้น",
  birthday: "อาตี๋ถือเค้กวันเกิด",
  memoryFound: "อาตี๋พบภาพความทรงจำ",
  timeCapsule: "อาตี๋ถือกล่องของขวัญ",
  goodbye: "อาตี๋โบกมือลา",
};
