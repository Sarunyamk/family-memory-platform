import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { HOME_JOURNEY_CONTENT } from "../constants/home-journey-content";
import { HomeAlbumScrollScene } from "./home-album-scroll-scene";
import { HomeBookScrollScene } from "./home-book-scroll-scene";
import { HomeTimelineScrollScene } from "./home-timeline-scroll-scene";
import { HomeTreeScrollScene } from "./home-tree-scroll-scene";

/**
 * Home scroll story: four scroll-linked scenes followed by Attee waving at the
 * end. Scroll-linked scenes reverse when scrolling back; reduced motion shows
 * the composed final scenes.
 */
export function HomeScrollStory() {
  return (
    <section
      aria-labelledby="home-journey-heading"
      className="home-journey flex flex-col gap-4 rounded-[30px] border border-gold-soft/70 bg-surface/85 p-3 shadow-card backdrop-blur sm:gap-5 sm:p-5"
    >
      <ScrollReveal>
        <header className="flex flex-col gap-1.5 px-1 pt-1">
          <p className="text-meta font-medium text-primary">{HOME_JOURNEY_CONTENT.eyebrow}</p>
          <h2
            id="home-journey-heading"
            className="font-serif text-h2 font-semibold text-foreground"
          >
            {HOME_JOURNEY_CONTENT.title}
          </h2>
          <p className="text-body text-ink-2">{HOME_JOURNEY_CONTENT.description}</p>
        </header>
      </ScrollReveal>
      <HomeTreeScrollScene />
      <HomeAlbumScrollScene />
      <HomeTimelineScrollScene />
      <HomeBookScrollScene />
      <div className="flex flex-col items-center gap-2 rounded-[24px] border border-dashed border-gold-soft/80 bg-background/40 px-4 py-5 text-center">
        <ScrollReveal>
          <AtteeMascot
            size="md"
            state="welcome"
            interactive
            className="mx-auto"
            label="อาตี๋โบกมือทักทายที่ท้ายเรื่อง"
          />
        </ScrollReveal>
        <div className="flex flex-col gap-1">
          <p className="font-serif text-h3 font-semibold text-foreground">
            {HOME_JOURNEY_CONTENT.finale.title}
          </p>
          <p className="text-meta text-ink-2">{HOME_JOURNEY_CONTENT.finale.description}</p>
        </div>
      </div>
    </section>
  );
}
