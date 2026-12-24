import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { HOME_STORY_STEPS } from "../constants/home-content";

export function HomeStory() {
  return (
    <section aria-labelledby="home-story-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-meta font-medium text-primary">เริ่มต้นที่บ้านหลังนี้</p>
        <h2 id="home-story-heading" className="font-serif text-h2 font-semibold text-foreground">
          สามขั้นตอนในการเก็บเรื่องราวครอบครัว
        </h2>
      </div>
      <ol className="grid gap-3.5 md:grid-cols-3">
        {HOME_STORY_STEPS.map((step, index) => (
          <li key={step.numeral}>
            <ScrollReveal delay={index * 0.08} className="h-full">
              <article className="flex h-full flex-col gap-2.5 rounded-[22px] border border-gold-soft/70 bg-surface/90 p-4 shadow-soft sm:p-5">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-gold-soft bg-gold-pale font-serif text-label font-semibold text-gold"
                >
                  {step.numeral}
                </span>
                <h3 className="font-serif text-h3 font-semibold leading-snug text-foreground">
                  {step.title}
                </h3>
                <p className="text-meta leading-relaxed text-ink-2">{step.description}</p>
              </article>
            </ScrollReveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
