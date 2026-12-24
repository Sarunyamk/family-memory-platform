"use client";

import { useRef } from "react";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HOME_JOURNEY_CONTENT } from "../constants/home-journey-content";

/** Scroll-linked timeline: the progress line and marker move through milestones. */
export function HomeTimelineScrollScene() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const lineScale = useTransform(scrollYProgress, [0.12, 0.8], [0.08, 1]);
  const markerPercent = useTransform(scrollYProgress, [0.12, 0.8], [4, 96]);
  const markerTop = useMotionTemplate`${markerPercent}%`;

  return (
    <article ref={ref} className="home-journey-scene">
      <div className="flex flex-col gap-2">
        <p className="text-meta font-medium text-primary">
          {HOME_JOURNEY_CONTENT.timeline.eyebrow}
        </p>
        <h3 className="font-serif text-h2 font-semibold text-foreground">
          {HOME_JOURNEY_CONTENT.timeline.title}
        </h3>
        <p className="text-body text-ink-2">{HOME_JOURNEY_CONTENT.timeline.description}</p>
      </div>
      <div className="home-journey-stage">
        <ol className="journey-timeline">
          <span aria-hidden="true" className="journey-timeline__rail">
            <motion.span
              className="journey-timeline__line"
              style={
                reduceMotion
                  ? { transform: "scaleY(1)" }
                  : { scaleY: lineScale, transformOrigin: "top" }
              }
            />
          </span>
          <motion.span
            aria-hidden="true"
            className="journey-timeline__marker"
            style={{ top: reduceMotion ? "96%" : markerTop }}
          />
          {HOME_JOURNEY_CONTENT.timeline.steps.map((step) => (
            <li key={step.period} className="journey-timeline__item">
              <span aria-hidden="true" className="journey-timeline__dot" />
              <div className="flex flex-col gap-0.5">
                <p className="text-meta font-semibold text-gold">{step.period}</p>
                <p className="font-serif text-label font-semibold text-foreground">{step.title}</p>
                <p className="text-meta text-muted">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
