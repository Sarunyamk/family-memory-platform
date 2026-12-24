import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LifeBookMemoryPreview } from "../types";

export function MemberLifeBookMemoryCard({ memory }: { memory: LifeBookMemoryPreview }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{memory.eventDateLabel}</Badge>
        </div>
        <CardTitle>{memory.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-body text-ink-2">{memory.excerpt}</p>
      </CardContent>
    </Card>
  );
}
