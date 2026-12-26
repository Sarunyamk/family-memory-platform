import { getPrisma } from "@/server/db/prisma";
import { listMemories } from "@/server/memories/memory-read";
import { MEMORY_LIST_PAGE_SIZE } from "../constants/memories-content";
import type { MemoryListData } from "../types";

export type MemoriesPageData = {
  list: MemoryListData;
};

/** Server initial data for the Family Memories list page. */
export async function loadMemoriesPageData(params: {
  actor: Parameters<typeof listMemories>[0]["actor"];
  familyId: string;
}): Promise<MemoriesPageData> {
  const { actor, familyId } = params;
  const list = await listMemories({
    db: getPrisma(),
    actor,
    familyId,
    query: { limit: MEMORY_LIST_PAGE_SIZE },
  });
  return { list };
}
