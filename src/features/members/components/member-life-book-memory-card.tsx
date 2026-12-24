import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LifeBookMemoryView } from "../types";

export function MemberLifeBookMemoryCard({ memory }: { memory: LifeBookMemoryView }) {
  return (
    <Card className="member-book-page h-full">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{memory.eventDateLabel}</Badge>
          {memory.archived ? <Badge tone="warning">เก็บถาวร</Badge> : null}
        </div>
        <CardTitle>{memory.title}</CardTitle>
      </CardHeader>
      {memory.likeSummary ? (
        <CardContent>
          <p className="text-meta text-muted">{memory.likeSummary}</p>
        </CardContent>
      ) : null}
    </Card>
  );
}
