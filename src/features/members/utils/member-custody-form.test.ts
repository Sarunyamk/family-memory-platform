import { describe, expect, it } from "vitest";
import type { MemberCustodyUser, MemberHelperView } from "../types";
import {
  filterAddableHelperCandidates,
  filterCustodianCandidates,
  formatCustodyUserFallback,
  formatCustodyUserLabel,
  isConfirmHelperSelected,
  isConfirmSelectionChanged,
  resolveConfirmHelperSelection,
} from "./member-custody-form";

const USER_A: MemberCustodyUser = {
  userId: "11111111-1111-4111-8111-111111111111",
  username: "owner_a",
  displayName: "สมปอง",
};
const USER_B: MemberCustodyUser = {
  userId: "22222222-2222-4222-8222-222222222222",
  username: "helper_b",
  displayName: "helper_b",
};
const USER_C: MemberCustodyUser = {
  userId: "33333333-3333-4333-8333-333333333333",
  username: null,
  displayName: "มาลี",
};

function helperRow(
  userId: string,
  status: MemberHelperView["status"],
): Pick<MemberHelperView, "userId" | "status"> {
  return { userId, status };
}

describe("member custody form helpers", () => {
  it("formats user fallback and option labels without duplicating username", () => {
    expect(formatCustodyUserFallback(USER_A.userId)).toBe("ผู้ใช้ #11111111");
    expect(formatCustodyUserLabel(USER_A)).toBe("สมปอง (owner_a)");
    expect(formatCustodyUserLabel(USER_B)).toBe("helper_b");
    expect(formatCustodyUserLabel(USER_C)).toBe("มาลี");
  });

  it("excludes existing helpers from addable helper candidates", () => {
    const users = [USER_A, USER_B, USER_C];
    const helpers = [helperRow(USER_B.userId, "active")];
    expect(filterAddableHelperCandidates({ users, helpers }).map((user) => user.userId)).toEqual([
      USER_A.userId,
      USER_C.userId,
    ]);
    expect(
      filterAddableHelperCandidates({
        users,
        helpers: [helperRow(USER_B.userId, "suspended")],
      }).map((user) => user.userId),
    ).toEqual([USER_A.userId, USER_C.userId]);
  });

  it("excludes the current custodian from custodian candidates", () => {
    const users = [USER_A, USER_B, USER_C];
    expect(
      filterCustodianCandidates({ users, custodianUserId: USER_B.userId }).map(
        (user) => user.userId,
      ),
    ).toEqual([USER_A.userId, USER_C.userId]);
    expect(
      filterCustodianCandidates({ users, custodianUserId: null }).map((user) => user.userId),
    ).toEqual([USER_A.userId, USER_B.userId, USER_C.userId]);
  });

  it("resolves confirmation selection from active status plus overrides", () => {
    const activeHelper = helperRow(USER_A.userId, "active");
    const suspendedHelper = helperRow(USER_B.userId, "suspended");
    const otherSuspendedHelper = helperRow(USER_C.userId, "suspended");
    const helpers = [activeHelper, suspendedHelper, otherSuspendedHelper];
    expect(isConfirmHelperSelected(activeHelper, {})).toBe(true);
    expect(isConfirmHelperSelected(suspendedHelper, {})).toBe(false);
    expect(isConfirmHelperSelected(suspendedHelper, { [USER_B.userId]: true })).toBe(true);
    expect(isConfirmHelperSelected(activeHelper, { [USER_A.userId]: false })).toBe(false);
    expect(resolveConfirmHelperSelection(helpers, { [USER_B.userId]: true })).toEqual([
      USER_A.userId,
      USER_B.userId,
    ]);
  });

  it("detects whether the confirmation selection differs from active helpers", () => {
    const helpers = [helperRow(USER_A.userId, "active"), helperRow(USER_B.userId, "suspended")];
    expect(isConfirmSelectionChanged(helpers, [USER_A.userId])).toBe(false);
    expect(isConfirmSelectionChanged(helpers, [USER_A.userId, USER_B.userId])).toBe(true);
    expect(isConfirmSelectionChanged(helpers, [USER_B.userId])).toBe(true);
    expect(isConfirmSelectionChanged(helpers, [])).toBe(true);
  });
});
