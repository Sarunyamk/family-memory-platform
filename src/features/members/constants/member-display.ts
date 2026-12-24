import type { MemberLifeStatus } from "@/domain/constants/members";
import type { BadgeTone } from "@/lib/constants/ui/badge";

export const MEMBER_LIFE_STATUS_PRESENTATION: Record<
  MemberLifeStatus,
  { label: string; tone: BadgeTone }
> = {
  living: { label: "มีชีวิต", tone: "success" },
  deceased: { label: "เสียชีวิต", tone: "neutral" },
  unknown: { label: "ไม่ทราบสถานะ", tone: "warning" },
};

export const MEMBER_FILTER_ALL_VALUE = "all";
