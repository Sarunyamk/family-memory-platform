import { BranchingRootsLogo } from "@/components/brand/branching-roots-logo";

export function HomeHeader() {
  return (
    <header className="relative flex flex-col gap-4 overflow-hidden rounded-[28px] border border-gold-soft/70 bg-surface/95 p-5 shadow-card backdrop-blur sm:p-7">
      <span aria-hidden="true" className="home-clouds">
        <span className="home-cloud home-cloud--one" />
        <span className="home-cloud home-cloud--two" />
        <span className="home-cloud home-cloud--three" />
      </span>
      <div className="relative z-10 flex items-center gap-3">
        <BranchingRootsLogo sizeClassName="size-16 sm:size-20" />
        <div className="flex min-w-0 flex-col">
          <p className="font-serif text-h2 font-semibold leading-tight text-primary">Our Roots</p>
          <p className="text-meta text-muted">สมุดครอบครัว · ความทรงจำของเรา</p>
        </div>
      </div>
      <h1 className="relative z-10 font-serif text-h1 font-semibold text-foreground sm:text-display">
        พื้นที่ความทรงจำของครอบครัว
      </h1>
      <p className="relative z-10 text-body-large text-ink-2">
        พื้นที่เก็บความสัมพันธ์ ความทรงจำ และเรื่องราวของครอบครัว — เริ่มต้นด้วยการเข้าสู่ระบบหรือตอบรับคำเชิญ
      </p>
    </header>
  );
}
