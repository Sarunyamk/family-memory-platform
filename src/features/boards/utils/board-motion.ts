import { MOTION_MOODS, type MotionMood } from "@/lib/constants/ui/motion";
import type { BoardCssVariableStyle } from "./board-object-preview-style";

const MOOD_CSS_EASING: Record<MotionMood, string> = {
  playful: "ease-out",
  celebratory: "ease-out",
  calm: "ease-in-out",
  reflective: "ease-in-out",
  neutral: "ease-out",
};

/** Exposes a motion mood as CSS custom properties for board animations. */
export function buildBoardMoodStyle(mood: MotionMood): BoardCssVariableStyle {
  return {
    "--board-mood-duration": `${MOTION_MOODS[mood].seconds}s`,
    "--board-mood-ease": MOOD_CSS_EASING[mood],
  };
}

export function boardMoodDurationMs(mood: MotionMood): number {
  return Math.round(MOTION_MOODS[mood].seconds * 1000);
}
