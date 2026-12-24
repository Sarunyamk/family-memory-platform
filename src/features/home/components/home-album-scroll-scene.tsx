"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HOME_JOURNEY_CONTENT } from "../constants/home-journey-content";

/** Scroll-linked album scene: scattered memory photos gather into a row. */
export function HomeAlbumScrollScene() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const x1 = useTransform(scrollYProgress, [0.1, 0.68], [-64, 0]);
  const y1 = useTransform(scrollYProgress, [0.1, 0.68], [34, 0]);
  const r1 = useTransform(scrollYProgress, [0.1, 0.68], [-20, -7]);
  const x2 = useTransform(scrollYProgress, [0.1, 0.68], [6, 0]);
  const y2 = useTransform(scrollYProgress, [0.1, 0.68], [54, 0]);
  const r2 = useTransform(scrollYProgress, [0.1, 0.68], [15, 1]);
  const x3 = useTransform(scrollYProgress, [0.1, 0.68], [64, 0]);
  const y3 = useTransform(scrollYProgress, [0.1, 0.68], [-24, 0]);
  const r3 = useTransform(scrollYProgress, [0.1, 0.68], [22, 8]);

  return (
    <article ref={ref} className="home-journey-scene">
      <div className="flex flex-col gap-2">
        <p className="text-meta font-medium text-primary">{HOME_JOURNEY_CONTENT.album.eyebrow}</p>
        <h3 className="font-serif text-h2 font-semibold text-foreground">
          {HOME_JOURNEY_CONTENT.album.title}
        </h3>
        <p className="text-body text-ink-2">{HOME_JOURNEY_CONTENT.album.description}</p>
      </div>
      <div className="home-journey-stage" aria-hidden="true">
        <div className="journey-album">
          <motion.div
            className="journey-photo journey-photo--one"
            style={reduceMotion ? { rotate: -7 } : { x: x1, y: y1, rotate: r1 }}
          >
            <span className="journey-photo__sun" />
            <span className="journey-photo__hill journey-photo__hill--back" />
            <span className="journey-photo__hill journey-photo__hill--front" />
            <span className="journey-photo__leaf" />
          </motion.div>
          <motion.div
            className="journey-photo journey-photo--two"
            style={reduceMotion ? { rotate: 1 } : { x: x2, y: y2, rotate: r2 }}
          >
            <span className="journey-photo__sun" />
            <span className="journey-photo__hill journey-photo__hill--back" />
            <span className="journey-photo__hill journey-photo__hill--front" />
            <span className="journey-photo__leaf" />
          </motion.div>
          <motion.div
            className="journey-photo journey-photo--three"
            style={reduceMotion ? { rotate: 8 } : { x: x3, y: y3, rotate: r3 }}
          >
            <span className="journey-photo__sun" />
            <span className="journey-photo__hill journey-photo__hill--back" />
            <span className="journey-photo__hill journey-photo__hill--front" />
            <span className="journey-photo__leaf" />
          </motion.div>
        </div>
      </div>
    </article>
  );
}
