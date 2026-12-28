import type { LifeBookMemoryView } from "../types";
import { MemberLifeBookMemoryCard } from "./member-life-book-memory-card";
import { MemberLifeBookReader } from "./member-life-book-reader";

export function MemberLifeBookSection({
  familyId,
  memories,
  memberName,
}: {
  familyId: string;
  memories: readonly LifeBookMemoryView[];
  memberName?: string;
}) {
  return (
    <section aria-labelledby="member-life-book-heading" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2
          id="member-life-book-heading"
          className="font-serif text-h2 font-semibold text-foreground"
        >
          Life Book
        </h2>
        <p className="text-body text-muted">ความทรงจำที่แท็กสมาชิกคนนี้ เรียงตามวันที่เหตุการณ์ล่าสุดก่อน</p>
      </div>
      <MemberLifeBookReader familyId={familyId} memories={memories} memberName={memberName} />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {memories.map((memory) => (
          <li key={memory.memoryId}>
            <MemberLifeBookMemoryCard memory={memory} />
          </li>
        ))}
      </ul>
    </section>
  );
}
