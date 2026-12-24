import { buildMemberCardView } from "@/features/members/utils/build-member-card-view";
import type {
  MemberCardSource,
  MemberCardView,
  MemberFilterOption,
} from "@/features/members/types";

export const PREVIEW_MEMBER_STATE_LINKS = [
  { id: "list", label: "รายการ", href: "/preview/ui/members" },
  { id: "loading", label: "กำลังโหลด", href: "/preview/ui/members/loading" },
  { id: "empty", label: "ยังไม่มีข้อมูล", href: "/preview/ui/members/empty" },
  { id: "error", label: "โหลดไม่สำเร็จ", href: "/preview/ui/members/error" },
  { id: "no-permission", label: "ไม่มีสิทธิ์", href: "/preview/ui/members/no-permission" },
] as const;

export type PreviewMemberState = (typeof PREVIEW_MEMBER_STATE_LINKS)[number]["id"];

export const PREVIEW_MEMBER_SOURCES: readonly MemberCardSource[] = [
  {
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
    bio: "ชอบทำสวนและเล่าเรื่องเก่า ๆ ให้หลานฟังทุกเย็น",
    effectiveGeneration: 1,
    computedGeneration: 1,
    hasOverride: false,
    generationConflict: false,
    ownerLinked: true,
  },
  {
    memberId: "preview-member-2",
    nickname: "ย่าสมศรี",
    alias: "ศรี",
    birthYear: 2482,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    occupation: "แม่บ้าน",
    hobbies: "ทำขนมไทย ร้องเพลง",
    catchphrase: "มากินข้าวกัน",
    bio: "เก็บสูตรขนมไทยของครอบครัวไว้ให้รุ่นหลัง",
    effectiveGeneration: 1,
    computedGeneration: 1,
    hasOverride: false,
    generationConflict: false,
    ownerLinked: true,
  },
  {
    memberId: "preview-member-3",
    nickname: "พ่อสมปอง",
    alias: "ปอง",
    birthYear: 2505,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    occupation: "ครู",
    hobbies: "อ่านหนังสือ",
    catchphrase: null,
    bio: null,
    effectiveGeneration: 2,
    computedGeneration: 2,
    hasOverride: false,
    generationConflict: false,
    ownerLinked: true,
  },
  {
    memberId: "preview-member-4",
    nickname: "หลานสมหวัง",
    alias: null,
    birthYear: null,
    birthYearUnknown: true,
    deathYear: null,
    lifeStatus: "unknown",
    occupation: "นักเรียน",
    hobbies: "วาดรูป",
    catchphrase: null,
    bio: "ยังไม่ทราบปีเกิดและสถานะชีวิต",
    effectiveGeneration: 3,
    computedGeneration: 2,
    hasOverride: true,
    generationConflict: true,
    ownerLinked: false,
  },
  {
    memberId: "preview-member-5",
    nickname: "น้าสมหญิง",
    alias: "หญิง",
    birthYear: 2508,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    occupation: "พยาบาล",
    hobbies: null,
    catchphrase: "สู้ ๆ นะ",
    bio: null,
    effectiveGeneration: 2,
    computedGeneration: 2,
    hasOverride: false,
    generationConflict: false,
    ownerLinked: false,
  },
];

export const PREVIEW_MEMBER_CARDS: readonly MemberCardView[] =
  PREVIEW_MEMBER_SOURCES.map(buildMemberCardView);

export const PREVIEW_GENERATION_FILTER_OPTIONS: readonly MemberFilterOption[] = [
  { value: "all", label: "ทุกรุ่น" },
  { value: "1", label: "รุ่น 1" },
  { value: "2", label: "รุ่น 2" },
  { value: "3", label: "รุ่น 3" },
];

export const PREVIEW_LIFE_STATUS_FILTER_OPTIONS: readonly MemberFilterOption[] = [
  { value: "all", label: "ทุกสถานะ" },
  { value: "living", label: "มีชีวิต" },
  { value: "deceased", label: "เสียชีวิต" },
  { value: "unknown", label: "ไม่ทราบสถานะ" },
];
