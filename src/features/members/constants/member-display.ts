import {
  MEMBER_LIFE_STATUSES,
  type MemberLifeStatus,
  type MemberRelativeKind,
} from "@/domain/constants/members";
import type { BadgeTone } from "@/lib/constants/ui/badge";
import type { MemberFilterOption } from "../types";

export const MEMBER_LIFE_STATUS_PRESENTATION: Record<
  MemberLifeStatus,
  { label: string; tone: BadgeTone }
> = {
  living: { label: "มีชีวิต", tone: "success" },
  deceased: { label: "เสียชีวิต", tone: "neutral" },
  unknown: { label: "ไม่ทราบสถานะ", tone: "warning" },
};

export const MEMBER_FILTER_ALL_VALUE = "all";
export const MEMBER_LIST_PAGE_SIZE = 20;

export const MEMBER_LIFE_STATUS_FILTER_OPTIONS: readonly MemberFilterOption[] = [
  { value: MEMBER_FILTER_ALL_VALUE, label: "ทุกสถานะ" },
  { value: "living", label: "มีชีวิต" },
  { value: "deceased", label: "เสียชีวิต" },
  { value: "unknown", label: "ไม่ทราบสถานะ" },
];

export const MEMBER_RELATIVE_GROUP_LABELS: Record<MemberRelativeKind, string> = {
  parents: "พ่อแม่",
  partners: "คู่สมรส/คู่ครอง",
  children: "ลูก",
  siblings: "พี่น้อง",
};

export function isMemberLifeStatus(value: string): value is MemberLifeStatus {
  return (MEMBER_LIFE_STATUSES as readonly string[]).includes(value);
}
