"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MOTION_EASING, MOTION_LEVELS, MOTION_MOODS } from "@/lib/constants/ui/motion";
import { MEMBER_LIFE_BOOK_CONTENT } from "../constants/member-life-book-content";
import { MemberProfileBookContext } from "../hooks/member-profile-book-context";
import { useMemberProfileBookHandoff } from "../hooks/use-member-profile-book-handoff";

export type MemberProfileBookExperienceProps = {
  overview: ReactNode;
  relatives: ReactNode;
  lifeBook: ReactNode;
};

/**
 * Profile entry motion: the overview card settles in like an expanded card,
 * relatives follow, and the Life Book section expands open like a book.
 * Scroll reveals run once and collapse to final states under reduced motion.
 * Also hosts the member-card → Life Book cover handoff overlay.
 */
export function MemberProfileBookExperience({
  overview,
  relatives,
  lifeBook,
}: MemberProfileBookExperienceProps) {
  const reduceMotion = useReducedMotion();
  const { controller, flying, overlayRef, overlayStyle } = useMemberProfileBookHandoff({
    reduceMotion: Boolean(reduceMotion),
  });

  return (
    <MemberProfileBookContext.Provider value={controller}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.965, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            duration: reduceMotion ? 0 : MOTION_MOODS.calm.seconds,
            ease: MOTION_MOODS.calm.ease,
          }}
        >
          {overview}
        </motion.div>
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{
            duration: reduceMotion ? 0 : MOTION_MOODS.neutral.seconds,
            ease: MOTION_MOODS.neutral.ease,
          }}
        >
          {relatives}
        </motion.div>
        <motion.div
          className="member-book-shell"
          initial={reduceMotion ? false : { scale: 0.985, y: 8 }}
          whileInView={{ scale: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{
            duration: reduceMotion ? 0 : MOTION_LEVELS.signature.seconds,
            ease: MOTION_EASING.out,
          }}
        >
          {lifeBook}
        </motion.div>
      </div>
      {flying ? (
        <div
          ref={overlayRef}
          aria-hidden="true"
          data-book-handoff-overlay="true"
          className="our-book-handoff our-life-book-cover-surface"
          style={overlayStyle}
        >
          <span className="text-meta font-medium text-primary">
            {MEMBER_LIFE_BOOK_CONTENT.readerCoverEyebrow}
          </span>
          <span className="font-serif text-h2 font-semibold text-foreground">
            {MEMBER_LIFE_BOOK_CONTENT.readerTitle}
          </span>
        </div>
      ) : null}
    </MemberProfileBookContext.Provider>
  );
}
