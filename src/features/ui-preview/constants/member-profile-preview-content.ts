import { buildMemberProfileDetailView } from "@/features/members/utils/build-member-profile-detail-view";
import type {
  LifeBookMemoryPreview,
  MemberProfileDetailView,
  MemberProfileSource,
  MemberRelativeGroup,
} from "@/features/members/types";

export const PREVIEW_PROFILE_STATE_LINKS = [
  { id: "loaded", label: "โปรไฟล์ + ความทรงจำ", href: "/preview/ui/members/profile" },
  { id: "loading", label: "กำลังโหลด", href: "/preview/ui/members/profile/loading" },
  {
    id: "empty-life-book",
    label: "ยังไม่มีความทรงจำ",
    href: "/preview/ui/members/profile/empty-life-book",
  },
  { id: "error", label: "โหลดไม่สำเร็จ", href: "/preview/ui/members/profile/error" },
] as const;

export type PreviewProfileState = (typeof PREVIEW_PROFILE_STATE_LINKS)[number]["id"];

const PREVIEW_PROFILE_SOURCE: MemberProfileSource = {
  memberId: "preview-member-1",
  nickname: "ปู่สมชาย",
  alias: "ชายใหญ่",
  birthYear: 2480,
  birthYearUnknown: false,
  deathYear: 2580,
  lifeStatus: "deceased",
  occupation: "เกษตรกร",
  hobbies: "ทำสวน เลี้ยงไก่",
  catchphrase: "กินข้าวหรือยัง",
  likes: "ต้นมะม่วงหลังบ้านและน้ำชาอุ่น ๆ",
  dislikes: "เสียงดังรบกวนตอนเช้า",
  bio: "ชอบทำสวนและเล่าเรื่องเก่า ๆ ให้หลานฟังทุกเย็น",
  effectiveGeneration: 1,
  computedGeneration: 1,
  hasOverride: false,
  generationConflict: false,
  ownerLinked: true,
};

export const PREVIEW_PROFILE_DETAIL: MemberProfileDetailView =
  buildMemberProfileDetailView(PREVIEW_PROFILE_SOURCE);

export const PREVIEW_PROFILE_RELATIVE_GROUPS: readonly MemberRelativeGroup[] = [
  { label: "คู่สมรส", names: ["ย่าสมศรี"] },
  { label: "ลูก", names: ["พ่อสมปอง", "น้าสมหญิง"] },
  { label: "หลาน", names: ["หลานสมหวัง"] },
];

export const PREVIEW_LIFE_BOOK_MEMORIES: readonly LifeBookMemoryPreview[] = [
  {
    memoryId: "preview-memory-1",
    title: "เช้าที่สวนหลังบ้าน",
    eventDateLabel: "พ.ศ. 2510",
    excerpt: "ตื่นเช้ามารดน้ำต้นมะม่วงแล้วเล่าให้หลานฟังว่าปลูกไว้ตั้งแต่ตอนพ่อสมปองเกิด",
  },
  {
    memoryId: "preview-memory-2",
    title: "วันแรกของพ่อสมปอง",
    eventDateLabel: "12 เม.ย. 2508",
    excerpt: "ปู่สมชายจูงมือพ่อสมปองเดินไปโรงเรียน พร้อมห่อข้าวและกล้วยน้ำว้าสองลูก",
  },
  {
    memoryId: "preview-memory-3",
    title: "เสียงหัวเราะในครัว",
    eventDateLabel: "26 ธ.ค. 2523",
    excerpt: "ทั้งบ้านช่วยกันทำขนมไทยในครัว ย่าสมศรีสอนวิธีนวดแป้งให้หลาน ๆ ดู",
  },
];
