import { describe, expect, it } from "vitest";
import { RELATIONSHIP_WARNINGS } from "@/domain/constants/relationships";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import type {
  MemberRelationshipCandidate,
  MemberRelationshipCouple,
  RelationshipApiView,
} from "../types";
import {
  applyRelationshipDirection,
  buildCreateRelationshipIntents,
  buildCreateRelationshipPayload,
  buildCreateRelationshipPayloadFromIntent,
  buildRelationshipRowFromApi,
  buildUpdateRelationshipPayload,
  createInitialRelationshipRow,
  defaultRelationshipFormValues,
  formatInitialSavedRelationshipLabel,
  formatRelationshipCoupleLabel,
  formatRelationshipDeletedAt,
  formatRelationshipHeadline,
  formatRelationshipMeta,
  formatRelationshipWarningMessages,
  INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
  isRelationshipIntentSatisfied,
  mapRelationshipFieldErrors,
  mergeRelationshipRowUpdate,
  normalizeSubtypeForDirection,
  readRelationshipWarningCodes,
  relationshipDirectionOptions,
  relationshipEdgeKey,
  relationshipFieldId,
  relationshipIntentEdge,
  relationshipKindForDirection,
  relationshipRowToEditValues,
  resolveRelationshipEndpoints,
  validateInitialRelationships,
  validateRelationshipEditValues,
  validateRelationshipFormValues,
  type RelationshipFormValues,
} from "./member-relationship-form";

const candidates: MemberRelationshipCandidate[] = [
  { memberId: "11111111-1111-4111-8111-111111111111", nickname: "สมปอง", alias: "พ่อปอง" },
  { memberId: "22222222-2222-4222-8222-222222222222", nickname: "สมศรี", alias: null },
];
const focusId = "33333333-3333-4333-8333-333333333333";
const spousePair: MemberRelationshipCouple = {
  coupleId: "44444444-4444-4444-8444-444444444444",
  subtype: "married",
  members: [candidates[0]!, candidates[1]!],
};

const coupleForm: RelationshipFormValues = {
  ...defaultRelationshipFormValues("focus_is_child_of_couple"),
  relativeCoupleId: spousePair.coupleId,
  subtype: "biological",
  roleLabel: " ลูก ",
};

const partnerForm: RelationshipFormValues = {
  direction: "partner",
  relativeMemberId: candidates[0]!.memberId,
  relativeCoupleId: "",
  subtype: "married",
  roleLabel: " คู่ชีวิต ",
  startedYear: "2510",
  endedYear: "2550",
};

const existingPartner = {
  kind: "partner" as const,
  fromMemberId: focusId,
  toMemberId: candidates[0]!.memberId,
};

const validRow = {
  rowId: "1",
  values: { ...defaultRelationshipFormValues(), relativeMemberId: candidates[0]!.memberId },
};

describe("member relationship form helpers", () => {
  it("derives kinds, direction labels, and subtype normalization", () => {
    expect(relationshipKindForDirection("focus_is_child")).toBe("parent_child");
    expect(relationshipKindForDirection("focus_is_child_of_couple")).toBe("parent_child");
    expect(relationshipKindForDirection("focus_is_parent")).toBe("parent_child");
    expect(relationshipKindForDirection("partner")).toBe("partner");
    expect(relationshipDirectionOptions("สมาชิกใหม่").map((option) => option.value)).toEqual([
      "focus_is_child",
      "focus_is_child_of_couple",
      "focus_is_parent",
      "partner",
    ]);
    expect(relationshipDirectionOptions("สมาชิกใหม่")[0]?.label).toContain("เป็นลูกของสมาชิกที่เลือก");
    expect(relationshipDirectionOptions("สมาชิกใหม่")[1]?.label).toContain(
      "เป็นลูกของคู่สมรส/คู่ครองหรืออดีตคู่",
    );
    expect(normalizeSubtypeForDirection("married", "focus_is_child")).toBe("biological");
    expect(normalizeSubtypeForDirection("biological", "partner")).toBe("married");
    const switchedAway = applyRelationshipDirection(partnerForm, "focus_is_parent");
    expect(switchedAway.subtype).toBe("biological");
    expect(switchedAway.startedYear).toBe("");
    expect(switchedAway.endedYear).toBe("");
    const switchedToCouple = applyRelationshipDirection(
      { ...partnerForm, relativeCoupleId: spousePair.coupleId },
      "focus_is_child_of_couple",
    );
    expect(switchedToCouple.relativeMemberId).toBe("");
    expect(switchedToCouple.relativeCoupleId).toBe(spousePair.coupleId);
    expect(switchedToCouple.subtype).toBe("biological");
    expect(applyRelationshipDirection(coupleForm, "focus_is_parent").relativeCoupleId).toBe("");
    expect(applyRelationshipDirection(defaultRelationshipFormValues(), "partner").subtype).toBe(
      "married",
    );
    expect(relationshipFieldId("prefix", "startedYear")).toBe("prefix-started-year");
    expect(relationshipFieldId("prefix", "relativeCoupleId")).toBe("prefix-couple");
  });

  it("resolves directed endpoints for child, parent, and partner directions", () => {
    const base = defaultRelationshipFormValues();
    const relative = candidates[0]!.memberId;
    expect(
      resolveRelationshipEndpoints({
        focusMemberId: focusId,
        values: { ...base, direction: "focus_is_child", relativeMemberId: relative },
      }),
    ).toEqual({ kind: "parent_child", fromMemberId: relative, toMemberId: focusId });
    expect(
      resolveRelationshipEndpoints({
        focusMemberId: focusId,
        values: { ...base, direction: "focus_is_parent", relativeMemberId: relative },
      }),
    ).toEqual({ kind: "parent_child", fromMemberId: focusId, toMemberId: relative });
    expect(
      resolveRelationshipEndpoints({
        focusMemberId: focusId,
        values: { ...base, direction: "partner", relativeMemberId: relative },
      }),
    ).toEqual({ kind: "partner", fromMemberId: focusId, toMemberId: relative });
  });

  it("builds create payloads for parent-child and partner forms", () => {
    expect(
      buildCreateRelationshipPayload({
        focusMemberId: focusId,
        values: {
          direction: "focus_is_child",
          relativeMemberId: candidates[0]!.memberId,
          relativeCoupleId: "",
          subtype: "adoptive",
          roleLabel: "  พ่อบุญธรรม ",
          startedYear: "2500",
          endedYear: "",
        },
        expectedTreeRevision: 7,
      }),
    ).toEqual({
      kind: "parent_child",
      fromMemberId: candidates[0]!.memberId,
      toMemberId: focusId,
      subtype: "adoptive",
      roleLabel: "พ่อบุญธรรม",
      expectedTreeRevision: 7,
    });
    expect(
      buildCreateRelationshipPayload({
        focusMemberId: focusId,
        values: partnerForm,
        expectedTreeRevision: 9,
        confirmWarnings: true,
      }),
    ).toEqual({
      kind: "partner",
      fromMemberId: focusId,
      toMemberId: candidates[0]!.memberId,
      subtype: "married",
      roleLabel: "คู่ชีวิต",
      startedYear: 2510,
      endedYear: 2550,
      confirmWarnings: true,
      expectedTreeRevision: 9,
    });
    expect(
      buildCreateRelationshipPayload({
        focusMemberId: focusId,
        values: { ...partnerForm, roleLabel: " ", startedYear: "", endedYear: "" },
        expectedTreeRevision: 1,
      }),
    ).toMatchObject({ roleLabel: null, startedYear: null, endedYear: null });
    expect(() =>
      buildCreateRelationshipPayload({
        focusMemberId: focusId,
        values: { ...partnerForm, startedYear: "abc" },
        expectedTreeRevision: 1,
      }),
    ).toThrow(RangeError);
  });

  it("expands a parent couple into two parent-child intents", () => {
    const intents = buildCreateRelationshipIntents({
      focusMemberId: focusId,
      values: coupleForm,
      couples: [spousePair],
    });
    expect(intents).toEqual([
      {
        kind: "parent_child",
        fromMemberId: candidates[0]!.memberId,
        toMemberId: focusId,
        subtype: "biological",
        roleLabel: "ลูก",
      },
      {
        kind: "parent_child",
        fromMemberId: candidates[1]!.memberId,
        toMemberId: focusId,
        subtype: "biological",
        roleLabel: "ลูก",
      },
    ]);
    expect(
      buildCreateRelationshipPayloadFromIntent({
        intent: intents[0]!,
        expectedTreeRevision: 5,
        confirmWarnings: true,
      }),
    ).toEqual({ ...intents[0], confirmWarnings: true, expectedTreeRevision: 5 });
    expect(
      buildCreateRelationshipPayloadFromIntent({
        intent: intents[1]!,
        expectedTreeRevision: 6,
      }),
    ).toEqual({ ...intents[1], expectedTreeRevision: 6 });
    expect(() =>
      buildCreateRelationshipPayload({
        focusMemberId: focusId,
        values: coupleForm,
        expectedTreeRevision: 1,
        couples: [spousePair],
      }),
    ).toThrow(RangeError);
    expect(
      buildCreateRelationshipIntents({
        focusMemberId: focusId,
        values: coupleForm,
        couples: [],
      }),
    ).toEqual([]);
    expect(formatRelationshipCoupleLabel(spousePair)).toBe("สมปอง (พ่อปอง) และ สมศรี (คู่สมรส)");
  });

  it("builds update payloads and converts rows to edit values", () => {
    const row = {
      subtype: "married" as const,
      roleLabel: "คู่ชีวิต",
      startedYear: 2510,
      endedYear: 2550,
    };
    expect(relationshipRowToEditValues({ ...row, endedYear: null })).toEqual({
      subtype: "married",
      roleLabel: "คู่ชีวิต",
      startedYear: "2510",
      endedYear: "",
    });
    expect(
      buildUpdateRelationshipPayload({
        kind: "partner",
        values: { subtype: "partnered", roleLabel: " ", startedYear: "", endedYear: "2540" },
        expectedTreeRevision: 4,
        confirmWarnings: true,
      }),
    ).toEqual({
      subtype: "partnered",
      roleLabel: null,
      startedYear: null,
      endedYear: 2540,
      confirmWarnings: true,
      expectedTreeRevision: 4,
    });
    expect(
      buildUpdateRelationshipPayload({
        kind: "parent_child",
        values: {
          subtype: "foster",
          roleLabel: "ผู้เลี้ยงดู",
          startedYear: "2500",
          endedYear: "2510",
        },
        expectedTreeRevision: 5,
      }),
    ).toEqual({
      subtype: "foster",
      roleLabel: "ผู้เลี้ยงดู",
      expectedTreeRevision: 5,
    });
  });

  it("validates add forms including duplicates, cycles, labels, and partner years", () => {
    const valid = defaultRelationshipFormValues();
    expect(
      validateRelationshipFormValues({
        values: { ...valid, relativeMemberId: candidates[0]!.memberId },
        candidates,
        focusMemberId: focusId,
      }),
    ).toEqual({});
    expect(
      validateRelationshipFormValues({
        values: valid,
        candidates,
        focusMemberId: focusId,
      }),
    ).toEqual({ relativeMemberId: MEMBER_RELATIONSHIP_CONTENT.validation.relativeRequired });
    expect(
      validateRelationshipFormValues({
        values: { ...valid, relativeMemberId: "missing" },
        candidates,
        focusMemberId: focusId,
      }).relativeMemberId,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.relativeInvalid);
    expect(
      validateRelationshipFormValues({
        values: { ...valid, relativeMemberId: focusId },
        candidates,
        focusMemberId: focusId,
      }).relativeMemberId,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.relativeSelf);
    expect(
      validateRelationshipFormValues({
        values: {
          ...valid,
          relativeMemberId: candidates[0]!.memberId,
          subtype: "married",
        },
        candidates,
        focusMemberId: focusId,
      }).subtype,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.subtypeInvalid);
    expect(
      validateRelationshipFormValues({
        values: {
          ...valid,
          relativeMemberId: candidates[0]!.memberId,
          roleLabel: "x".repeat(61),
        },
        candidates,
        focusMemberId: focusId,
      }).roleLabel,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.roleLabelTooLong);

    const partnerErrors = validateRelationshipFormValues({
      values: {
        ...partnerForm,
        startedYear: "abc",
        endedYear: "10000",
      },
      candidates,
      focusMemberId: focusId,
    });
    expect(partnerErrors.startedYear).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.yearInvalid);
    expect(partnerErrors.endedYear).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.yearInvalid);
    const endedBefore = validateRelationshipFormValues({
      values: { ...partnerForm, startedYear: "2550", endedYear: "2510" },
      candidates,
      focusMemberId: focusId,
    });
    expect(endedBefore.endedYear).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.endedBeforeStarted);

    const duplicatePartner = validateRelationshipFormValues({
      values: partnerForm,
      candidates,
      focusMemberId: focusId,
      existingRelationships: [existingPartner],
    });
    expect(duplicatePartner.relativeMemberId).toBe(
      MEMBER_RELATIONSHIP_CONTENT.validation.duplicate,
    );
    const duplicateReversedPartner = validateRelationshipFormValues({
      values: partnerForm,
      candidates,
      focusMemberId: focusId,
      existingRelationships: [
        {
          kind: "partner",
          fromMemberId: candidates[0]!.memberId,
          toMemberId: focusId,
        },
      ],
    });
    expect(duplicateReversedPartner.relativeMemberId).toBe(
      MEMBER_RELATIONSHIP_CONTENT.validation.duplicate,
    );
    const duplicateParent = validateRelationshipFormValues({
      values: { ...valid, relativeMemberId: candidates[0]!.memberId },
      candidates,
      focusMemberId: focusId,
      existingRelationships: [
        {
          kind: "parent_child",
          fromMemberId: candidates[0]!.memberId,
          toMemberId: focusId,
        },
      ],
    });
    expect(duplicateParent.relativeMemberId).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.duplicate);
    const reverseParent = validateRelationshipFormValues({
      values: {
        ...valid,
        direction: "focus_is_parent",
        relativeMemberId: candidates[0]!.memberId,
      },
      candidates,
      focusMemberId: focusId,
      existingRelationships: [
        {
          kind: "parent_child",
          fromMemberId: candidates[0]!.memberId,
          toMemberId: focusId,
        },
      ],
    });
    expect(reverseParent.relativeMemberId).toBe(
      MEMBER_RELATIONSHIP_CONTENT.validation.reverseParentCycle,
    );
  });

  it("validates couple parent targets and partial parent satisfaction", () => {
    expect(
      validateRelationshipFormValues({
        values: { ...coupleForm, relativeCoupleId: "" },
        candidates,
        focusMemberId: focusId,
        couples: [spousePair],
      }).relativeCoupleId,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.coupleRequired);
    expect(
      validateRelationshipFormValues({
        values: { ...coupleForm, relativeCoupleId: "missing" },
        candidates,
        focusMemberId: focusId,
        couples: [spousePair],
      }).relativeCoupleId,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.coupleInvalid);
    expect(
      validateRelationshipFormValues({
        values: coupleForm,
        candidates,
        focusMemberId: focusId,
        couples: [spousePair],
      }),
    ).toEqual({});
    const firstParentEdge = {
      kind: "parent_child" as const,
      fromMemberId: candidates[0]!.memberId,
      toMemberId: focusId,
    };
    const secondParentEdge = {
      kind: "parent_child" as const,
      fromMemberId: candidates[1]!.memberId,
      toMemberId: focusId,
    };
    expect(
      validateRelationshipFormValues({
        values: coupleForm,
        candidates,
        focusMemberId: focusId,
        couples: [spousePair],
        existingRelationships: [firstParentEdge],
      }),
    ).toEqual({});
    expect(
      validateRelationshipFormValues({
        values: coupleForm,
        candidates,
        focusMemberId: focusId,
        couples: [spousePair],
        existingRelationships: [firstParentEdge, secondParentEdge],
      }).relativeCoupleId,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.duplicate);
    expect(
      validateRelationshipFormValues({
        values: coupleForm,
        candidates,
        focusMemberId: focusId,
        couples: [spousePair],
        existingRelationships: [
          {
            kind: "parent_child",
            fromMemberId: focusId,
            toMemberId: candidates[0]!.memberId,
          },
        ],
      }).relativeCoupleId,
    ).toBe(MEMBER_RELATIONSHIP_CONTENT.validation.reverseParentCycle);
    const intents = buildCreateRelationshipIntents({
      focusMemberId: focusId,
      values: coupleForm,
      couples: [spousePair],
    });
    expect(isRelationshipIntentSatisfied(intents[0]!, [firstParentEdge])).toBe(true);
    expect(isRelationshipIntentSatisfied(intents[1]!, [firstParentEdge])).toBe(false);
    expect(relationshipEdgeKey(relationshipIntentEdge(intents[0]!))).toContain("parent_child:");
  });

  it("validates edit values by kind and partner year ordering", () => {
    expect(
      validateRelationshipEditValues({
        kind: "parent_child",
        values: {
          subtype: "biological",
          roleLabel: "",
          startedYear: "invalid-ignored",
          endedYear: "",
        },
      }),
    ).toEqual({});
    expect(
      validateRelationshipEditValues({
        kind: "parent_child",
        values: {
          subtype: "married",
          roleLabel: "x".repeat(61),
          startedYear: "",
          endedYear: "",
        },
      }),
    ).toEqual({
      subtype: MEMBER_RELATIONSHIP_CONTENT.validation.subtypeInvalid,
      roleLabel: MEMBER_RELATIONSHIP_CONTENT.validation.roleLabelTooLong,
    });
    expect(
      validateRelationshipEditValues({
        kind: "partner",
        values: {
          subtype: "married",
          roleLabel: "",
          startedYear: "2550",
          endedYear: "2540",
        },
      }),
    ).toEqual({ endedYear: MEMBER_RELATIONSHIP_CONTENT.validation.endedBeforeStarted });
  });

  it("validates mandatory initial relationships, duplicates, saved rows, and row cap", () => {
    expect(validateInitialRelationships({ rows: [], candidates: [], saved: [] })).toEqual({
      ok: true,
    });
    expect(validateInitialRelationships({ rows: [], candidates, saved: [] })).toEqual({
      ok: false,
      errorsByRow: {},
      formError: MEMBER_RELATIONSHIP_CONTENT.validation.rowsRequired,
      firstInvalid: null,
    });
    const first = createInitialRelationshipRow("1");
    expect(
      validateInitialRelationships({
        rows: [first],
        candidates,
        saved: [],
      }),
    ).toEqual({
      ok: false,
      errorsByRow: {
        "1": { relativeMemberId: MEMBER_RELATIONSHIP_CONTENT.validation.relativeRequired },
      },
      formError: null,
      firstInvalid: { rowId: "1", field: "relativeMemberId" },
    });
    expect(validateInitialRelationships({ rows: [validRow], candidates, saved: [] })).toEqual({
      ok: true,
    });
    const duplicate = {
      rowId: "2",
      values: {
        ...defaultRelationshipFormValues(),
        relativeMemberId: candidates[0]!.memberId,
      },
    };
    expect(
      validateInitialRelationships({ rows: [validRow, duplicate], candidates, saved: [] }),
    ).toMatchObject({
      ok: false,
      firstInvalid: { rowId: "2", field: "relativeMemberId" },
    });
    const reverse = {
      rowId: "2",
      values: {
        ...defaultRelationshipFormValues("focus_is_parent"),
        relativeMemberId: candidates[0]!.memberId,
      },
    };
    const reverseResult = validateInitialRelationships({
      rows: [validRow, reverse],
      candidates,
      saved: [],
    });
    expect(reverseResult).toMatchObject({ ok: false });
    if (!reverseResult.ok) {
      expect(reverseResult.errorsByRow["2"]?.relativeMemberId).toBe(
        MEMBER_RELATIONSHIP_CONTENT.validation.reverseParentCycle,
      );
    }
    const savedEdge = {
      kind: "parent_child" as const,
      fromMemberId: candidates[0]!.memberId,
      toMemberId: INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
    };
    const otherRowSaved = {
      key: "saved-other",
      rowId: "other",
      label: "saved",
      edge: savedEdge,
    };
    expect(
      validateInitialRelationships({
        rows: [validRow],
        candidates,
        saved: [otherRowSaved],
      }),
    ).toMatchObject({ ok: false });
    expect(
      validateInitialRelationships({
        rows: [validRow],
        candidates,
        saved: [{ ...otherRowSaved, rowId: "1" }],
      }),
    ).toEqual({ ok: true });
    expect(
      validateInitialRelationships({
        rows: [],
        candidates,
        saved: [otherRowSaved],
      }),
    ).toEqual({ ok: true });

    const coupleRow = { rowId: "couple", values: coupleForm };
    expect(
      validateInitialRelationships({
        rows: [coupleRow],
        candidates,
        couples: [spousePair],
        saved: [],
      }),
    ).toEqual({ ok: true });
    const coupleDuplicate = {
      rowId: "single",
      values: {
        ...defaultRelationshipFormValues(),
        relativeMemberId: candidates[0]!.memberId,
      },
    };
    const coupleDupResult = validateInitialRelationships({
      rows: [coupleRow, coupleDuplicate],
      candidates,
      couples: [spousePair],
      saved: [],
    });
    expect(coupleDupResult).toMatchObject({ ok: false });
    if (!coupleDupResult.ok) {
      expect(coupleDupResult.errorsByRow["single"]?.relativeMemberId).toBe(
        MEMBER_RELATIONSHIP_CONTENT.validation.duplicate,
      );
    }
    const partialCoupleSaved = [
      {
        key: "couple-partial",
        rowId: "couple",
        label: "saved",
        edge: {
          kind: "parent_child" as const,
          fromMemberId: candidates[0]!.memberId,
          toMemberId: INITIAL_RELATIONSHIP_FOCUS_PLACEHOLDER,
        },
      },
    ];
    expect(
      validateInitialRelationships({
        rows: [coupleRow],
        candidates,
        couples: [spousePair],
        saved: partialCoupleSaved,
      }),
    ).toEqual({ ok: true });
    const coupleOtherRowSaved = validateInitialRelationships({
      rows: [coupleRow],
      candidates,
      couples: [spousePair],
      saved: [{ ...partialCoupleSaved[0]!, rowId: "other" }],
    });
    expect(coupleOtherRowSaved).toMatchObject({ ok: false });
    if (!coupleOtherRowSaved.ok) {
      expect(coupleOtherRowSaved.errorsByRow["couple"]?.relativeCoupleId).toBe(
        MEMBER_RELATIONSHIP_CONTENT.validation.duplicate,
      );
    }
  });

  it("reads and maps warnings and server field errors", () => {
    expect(readRelationshipWarningCodes(undefined)).toEqual([]);
    expect(
      readRelationshipWarningCodes({
        warnings: [
          RELATIONSHIP_WARNINGS.moreThanTwoBiologicalParents,
          RELATIONSHIP_WARNINGS.moreThanTwoBiologicalParents,
          RELATIONSHIP_WARNINGS.partnerBloodRelative,
          42,
        ],
      }),
    ).toEqual([
      RELATIONSHIP_WARNINGS.moreThanTwoBiologicalParents,
      RELATIONSHIP_WARNINGS.partnerBloodRelative,
    ]);
    expect(
      formatRelationshipWarningMessages([
        RELATIONSHIP_WARNINGS.moreThanTwoBiologicalParents,
        RELATIONSHIP_WARNINGS.partnerBloodRelative,
        "OTHER",
      ]),
    ).toEqual([
      MEMBER_RELATIONSHIP_CONTENT.warnings.messages.MORE_THAN_TWO_BIOLOGICAL_PARENTS,
      MEMBER_RELATIONSHIP_CONTENT.warnings.messages.PARTNER_BLOOD_RELATIVE,
      MEMBER_RELATIONSHIP_CONTENT.warnings.unknown,
    ]);
    expect(formatRelationshipWarningMessages([])).toEqual([
      MEMBER_RELATIONSHIP_CONTENT.warnings.unknown,
    ]);
    const mapped = mapRelationshipFieldErrors([
      { field: "toMemberId", code: "SELF" },
      { field: "subtype", code: "INVALID_FOR_KIND" },
      { field: "roleLabel", code: "INVALID_LENGTH" },
      { field: "roleLabel", code: "OTHER" },
      { field: "endedYear", code: "BEFORE_STARTED_YEAR" },
      { field: "startedYear", code: "INVALID_TYPE" },
      { field: "body", code: "REQUIRED" },
    ]);
    expect(mapped.errors).toEqual({
      relativeMemberId: MEMBER_RELATIONSHIP_CONTENT.validation.relativeInvalid,
      subtype: MEMBER_RELATIONSHIP_CONTENT.validation.subtypeInvalid,
      roleLabel: MEMBER_RELATIONSHIP_CONTENT.validation.invalidField,
      endedYear: MEMBER_RELATIONSHIP_CONTENT.validation.endedBeforeStarted,
      startedYear: MEMBER_RELATIONSHIP_CONTENT.validation.yearInvalid,
    });
    expect(mapped.hasUnmapped).toBe(true);
    expect(
      mapRelationshipFieldErrors([{ field: "toMemberId", code: "SELF" }], {
        includeRelative: false,
      }),
    ).toEqual({ errors: {}, hasUnmapped: true });
  });

  it("formats relationship rows, updates, and saved labels for display", () => {
    const apiView: RelationshipApiView = {
      relationshipId: "rel-1",
      familyId: "fam-1",
      kind: "partner",
      fromMemberId: focusId,
      toMemberId: candidates[0]!.memberId,
      subtype: "married",
      roleLabel: "คู่ชีวิต",
      startedYear: 2510,
      endedYear: 2550,
      createdAt: "2026-12-25T00:00:00.000Z",
      updatedAt: "2026-12-25T00:00:00.000Z",
    };
    const built = buildRelationshipRowFromApi({
      relationship: apiView,
      focusMemberId: focusId,
      focusNickname: "สมชาย",
      relativeMemberId: candidates[0]!.memberId,
      relativeNickname: "สมปอง",
    });
    expect(built).toMatchObject({
      fromNickname: "สมชาย",
      toNickname: "สมปอง",
      deletedAt: null,
    });
    const updated = mergeRelationshipRowUpdate(built, {
      ...apiView,
      subtype: "former",
      roleLabel: null,
      endedYear: 2555,
    });
    expect(updated).toMatchObject({ subtype: "former", roleLabel: null, endedYear: 2555 });
    expect(formatRelationshipHeadline(built)).toBe("สมชาย กับ สมปอง");
    expect(formatRelationshipMeta(built)).toBe(
      `คู่สมรส/คู่ครอง: คู่สมรส · บทบาท: คู่ชีวิต · ช่วงปี พ.ศ. 2510 – 2550`,
    );
    expect(
      formatRelationshipHeadline({
        kind: "parent_child",
        fromNickname: "สมปอง",
        toNickname: "สมชาย",
      }),
    ).toBe("สมปอง เป็นพ่อแม่ของ สมชาย");
    expect(
      formatRelationshipMeta({
        kind: "partner",
        subtype: "partnered",
        roleLabel: null,
        startedYear: 2510,
        endedYear: null,
      }),
    ).toBe("คู่สมรส/คู่ครอง: คู่ครอง · เริ่ม พ.ศ. 2510");
    expect(
      formatRelationshipMeta({
        kind: "partner",
        subtype: "former",
        roleLabel: null,
        startedYear: null,
        endedYear: 2550,
      }),
    ).toBe("คู่สมรส/คู่ครอง: อดีตคู่ · สิ้นสุด พ.ศ. 2550");
    expect(formatInitialSavedRelationshipLabel(validRow.values, "สมปอง (พ่อปอง)")).toBe(
      "สมาชิกใหม่เป็นลูกของ สมปอง (พ่อปอง) (พ่อแม่สายเลือด)",
    );
    expect(formatRelationshipDeletedAt("2026-12-25T00:00:00.000Z", "Asia/Bangkok")).toContain(
      "2569",
    );
  });
});
