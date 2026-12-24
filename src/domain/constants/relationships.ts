export const RELATIONSHIP_KINDS = ["parent_child", "partner"] as const;
export type RelationshipKind = (typeof RELATIONSHIP_KINDS)[number];

export const PARENT_CHILD_SUBTYPES = [
  "biological",
  "adoptive",
  "step",
  "foster",
  "unknown",
] as const;
export type ParentChildSubtype = (typeof PARENT_CHILD_SUBTYPES)[number];

export const PARTNER_SUBTYPES = ["married", "partnered", "former"] as const;
export type PartnerSubtype = (typeof PARTNER_SUBTYPES)[number];

export const RELATIONSHIP_SUBTYPES = [...PARENT_CHILD_SUBTYPES, ...PARTNER_SUBTYPES] as const;
export type RelationshipSubtype = (typeof RELATIONSHIP_SUBTYPES)[number];

export const RELATIONSHIP_SUBTYPES_BY_KIND = {
  parent_child: PARENT_CHILD_SUBTYPES,
  partner: PARTNER_SUBTYPES,
} as const satisfies Record<RelationshipKind, readonly RelationshipSubtype[]>;

export const RELATIONSHIP_YEAR_BOUNDS = {
  min: 1,
  max: 9999,
} as const;

export const RELATIONSHIP_LIMITS = {
  roleLabelMaxLength: 60,
  maxBiologicalParents: 2,
} as const;

export const RELATIONSHIP_WARNINGS = {
  moreThanTwoBiologicalParents: "MORE_THAN_TWO_BIOLOGICAL_PARENTS",
  partnerBloodRelative: "PARTNER_BLOOD_RELATIVE",
} as const;

export type RelationshipWarning =
  (typeof RELATIONSHIP_WARNINGS)[keyof typeof RELATIONSHIP_WARNINGS];
