import { afterEach, describe, expect, it, vi } from "vitest";
import { setAccessLogActorId } from "@/server/http/access-log-context";
import {
  classifyPageThrownError,
  logPageAccess,
  normalizePageAccessRoute,
  withPageAccessLog,
} from "./page-access-log";

afterEach(() => {
  vi.restoreAllMocks();
});

function loggedEntries(calls: unknown[][]): Record<string, unknown>[] {
  return calls.map((call) => JSON.parse(String(call[0])) as Record<string, unknown>);
}

function redirectError(digest: string): Error {
  return Object.assign(new Error("NEXT_REDIRECT"), { digest });
}

describe("page access log helpers", () => {
  it("normalizes dynamic page segments to :id and strips nothing else", () => {
    expect(normalizePageAccessRoute("/")).toBe("/");
    expect(normalizePageAccessRoute("/account/exports")).toBe("/account/exports");
    expect(normalizePageAccessRoute("/families/[familyId]/members/[memberId]/edit")).toBe(
      "/families/:id/members/:id/edit",
    );
    expect(normalizePageAccessRoute("/families/[familyId]/groups/[groupId]")).toBe(
      "/families/:id/groups/:id",
    );
  });

  it("classifies Next redirects and not-found fallbacks as control flow", () => {
    expect(
      classifyPageThrownError(redirectError("NEXT_REDIRECT;replace;/login?next=%2Faccount;307;")),
    ).toEqual({ status: 307, outcome: "redirect", controlFlow: true });
    expect(classifyPageThrownError(redirectError("NEXT_REDIRECT;push;/account;303;"))).toEqual({
      status: 303,
      outcome: "redirect",
      controlFlow: true,
    });
    expect(
      classifyPageThrownError(
        Object.assign(new Error("404"), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" }),
      ),
    ).toEqual({ status: 404, outcome: "client_error", controlFlow: true });
    expect(classifyPageThrownError(new Error("boom secret=abc"))).toEqual({
      status: 500,
      outcome: "server_error",
      controlFlow: false,
    });
  });

  it("writes a page.request entry with route, status, outcome and duration", () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    logPageAccess({
      route: "/families/[familyId]/exports",
      requestId: "page-req-1",
      status: 200,
      startedAtMs: 1000,
      nowMs: 1045,
    });
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const entry = JSON.parse(String(infoSpy.mock.calls[0]?.[0]));
    expect(entry).toMatchObject({
      level: "info",
      event: "page.request",
      requestId: "page-req-1",
      method: "GET",
      route: "/families/:id/exports",
      status: 200,
      outcome: "success",
      durationMs: 45,
    });
    expect(entry.actorId).toBeUndefined();
    expect(typeof entry.timestamp).toBe("string");
  });

  it("logs successful page renders with the actorId resolved during render", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const AccountPage = withPageAccessLog("/account", async () => {
      setAccessLogActorId("actor-account");
      return "account-page";
    });
    await expect(AccountPage()).resolves.toBe("account-page");
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const entry = JSON.parse(String(infoSpy.mock.calls[0]?.[0]));
    expect(entry).toMatchObject({
      event: "page.request",
      method: "GET",
      route: "/account",
      status: 200,
      outcome: "success",
      actorId: "actor-account",
    });
    expect(typeof entry.requestId).toBe("string");
    expect(typeof entry.durationMs).toBe("number");
  });

  it("keeps prop-based pages typed and logs without an actorId when anonymous", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const MemberEditPage = withPageAccessLog<{ params: Promise<{ memberId: string }> }>(
      "/families/[familyId]/members/[memberId]/edit",
      async ({ params }) => (await params).memberId,
    );
    await expect(
      MemberEditPage({ params: Promise.resolve({ memberId: "member-1" }) }),
    ).resolves.toBe("member-1");
    const entry = JSON.parse(String(infoSpy.mock.calls[0]?.[0]));
    expect(entry).toMatchObject({
      event: "page.request",
      route: "/families/:id/members/:id/edit",
      status: 200,
      outcome: "success",
    });
    expect(entry.actorId).toBeUndefined();
  });

  it("logs redirects and not-found fallbacks without error logs and rethrows unchanged", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const redirect = redirectError("NEXT_REDIRECT;replace;/login?next=%2Faccount;307;");
    const AccountPage = withPageAccessLog("/account", async () => {
      throw redirect;
    });
    await expect(AccountPage()).rejects.toBe(redirect);
    const notFound = Object.assign(new Error("not found"), {
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
    const EditPage = withPageAccessLog<{
      params: Promise<{ familyId: string; memberId: string }>;
    }>("/families/[familyId]/members/[memberId]/edit", async ({ params }) => {
      await params;
      throw notFound;
    });
    await expect(
      EditPage({ params: Promise.resolve({ familyId: "f", memberId: "m" }) }),
    ).rejects.toBe(notFound);
    expect(errorSpy).not.toHaveBeenCalled();
    const entries = loggedEntries(infoSpy.mock.calls);
    expect(entries[0]).toMatchObject({
      event: "page.request",
      route: "/account",
      status: 307,
      outcome: "redirect",
    });
    expect(entries[1]).toMatchObject({
      event: "page.request",
      route: "/families/:id/members/:id/edit",
      status: 404,
      outcome: "client_error",
    });
    const raw = JSON.stringify(entries);
    expect(raw).not.toContain("/login?next=");
    expect(raw).not.toContain("not found");
  });

  it("logs unknown page errors as redacted errors plus a 500 page.request and rethrows", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failure = new Error("database failed secret=abc123");
    const ExportsPage = withPageAccessLog<{ params: Promise<{ familyId: string }> }>(
      "/families/[familyId]/exports",
      async ({ params }) => {
        await params;
        throw failure;
      },
    );
    await expect(ExportsPage({ params: Promise.resolve({ familyId: "f" }) })).rejects.toBe(failure);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const errorRaw = String(errorSpy.mock.calls[0]?.[0]);
    expect(errorRaw).not.toContain("database failed");
    expect(errorRaw).not.toContain("secret=abc123");
    const errorEntry = JSON.parse(errorRaw);
    expect(errorEntry).toMatchObject({
      level: "error",
      event: "page.unhandled_error",
      route: "/families/:id/exports",
      errorType: "Error",
    });
    expect(typeof errorEntry.requestId).toBe("string");
    const accessEntry = JSON.parse(String(infoSpy.mock.calls[0]?.[0]));
    expect(accessEntry).toMatchObject({
      event: "page.request",
      requestId: errorEntry.requestId,
      route: "/families/:id/exports",
      status: 500,
      outcome: "server_error",
    });
  });
});
