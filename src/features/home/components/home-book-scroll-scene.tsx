"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HOME_JOURNEY_CONTENT } from "../constants/home-journey-content";

/** Scroll-linked 3D book cover + film strip unrolling as the scene passes. */
export function HomeBookScrollScene() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const coverRotate = useTransform(scrollYProgress, [0.18, 0.66], [0, -118]);
  const filmX = useTransform(scrollYProgress, [0.16, 0.78], [42, -7]);
  const filmRotate = useTransform(scrollYProgress, [0.16, 0.78], [-2.5, 0]);

  return (
    <article ref={ref} className="home-journey-scene">
      <div className="flex flex-col gap-2">
        <p className="text-meta font-medium text-primary">{HOME_JOURNEY_CONTENT.legacy.eyebrow}</p>
        <h3 className="font-serif text-h2 font-semibold text-foreground">
          {HOME_JOURNEY_CONTENT.legacy.title}
        </h3>
        <p className="text-body text-ink-2">{HOME_JOURNEY_CONTENT.legacy.description}</p>
      </div>
      <div className="home-journey-stage" aria-hidden="true">
        <div className="journey-book-wrap">
          <div className="journey-book">
            <div className="journey-book__pages">
              <span className="journey-book__ribbon" />
              <p className="journey-book__eyebrow">Family Legacy</p>
              <p className="journey-book__title">Our Roots</p>
              <span className="journey-book__line" />
              <span className="journey-book__line journey-book__line--short" />
              <span className="journey-book__line" />
              <div className="journey-book__portrait" />
            </div>
            <motion.div
              className="journey-book__cover"
              style={
                reduceMotion
                  ? { rotateY: -118, transformOrigin: "left center" }
                  : { rotateY: coverRotate, transformOrigin: "left center" }
              }
            >
              <span className="journey-book__cover-frame" />
              <span className="journey-book__cover-leaf" />
              <p className="journey-book__cover-title">Our Roots</p>
              <p className="journey-book__cover-subtitle">สมุดครอบครัว</p>
            </motion.div>
          </div>
          <motion.div
            className="journey-film"
            style={reduceMotion ? { x: -7, rotate: 0 } : { x: filmX, rotate: filmRotate }}
          >
            {Array.from({ length: 5 }, (_, index) => (
              <span key={index} className="journey-film__frame" />
            ))}
          </motion.div>
        </div>
      </div>
    </article>
  );
}
