import { MOTION_EASING } from "@/lib/constants/ui/motion";
import {
  TREE_TEMP_VIEW_BOARD_RETURN_MS,
  TREE_TEMP_VIEW_ENTER_DURATION_MS,
  TREE_TEMP_VIEW_EXIT_DURATION_MS,
} from "../constants/tree-display";

export type TreeTemporaryViewFrame = {
  opacity: number;
  y: number;
  scale: number;
};

type MotionTransition = {
  duration: number;
  ease: typeof MOTION_EASING.out;
};

export type TreeTemporaryViewMotion = {
  initial: false | TreeTemporaryViewFrame;
  animate: TreeTemporaryViewFrame;
  exit: TreeTemporaryViewFrame;
  transition: MotionTransition;
  exitTransition: MotionTransition;
};

const ENTER_OFFSET_Y = 12;
const ENTER_SCALE = 0.985;
const EXIT_OFFSET_Y = -8;
const EXIT_SCALE = 0.99;

/**
 * Fade/slide choreography for the outside-branch temporary view. Opening
 * settles in from below; returning lifts away before the canvas fades back.
 * Reduced motion renders both states instantly with no offset/fade.
 */
export function buildTreeTemporaryViewMotion(reduceMotion: boolean): TreeTemporaryViewMotion {
  return {
    initial: reduceMotion ? false : { opacity: 0, y: ENTER_OFFSET_Y, scale: ENTER_SCALE },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: reduceMotion
      ? { opacity: 1, y: 0, scale: 1 }
      : { opacity: 0, y: EXIT_OFFSET_Y, scale: EXIT_SCALE },
    transition: {
      duration: reduceMotion ? 0 : TREE_TEMP_VIEW_ENTER_DURATION_MS / 1000,
      ease: MOTION_EASING.out,
    },
    exitTransition: {
      duration: reduceMotion ? 0 : TREE_TEMP_VIEW_EXIT_DURATION_MS / 1000,
      ease: MOTION_EASING.out,
    },
  };
}

export type TreeBoardReturnMotion = {
  hidden: { opacity: number };
  visible: { opacity: number };
  transition: MotionTransition;
};

/**
 * Subtle canvas fade while bringing the hidden board back after the temporary
 * view finishes exiting. The canvas itself stays mounted so viewport, zoom,
 * folds, and selection are preserved.
 */
export function buildTreeBoardReturnMotion(reduceMotion: boolean): TreeBoardReturnMotion {
  return {
    hidden: { opacity: reduceMotion ? 1 : 0 },
    visible: { opacity: 1 },
    transition: {
      duration: reduceMotion ? 0 : TREE_TEMP_VIEW_BOARD_RETURN_MS / 1000,
      ease: MOTION_EASING.out,
    },
  };
}
