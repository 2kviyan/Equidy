import { describe, expect, it } from "vitest";
import { TokenVerificationError } from "@clerk/backend/errors";
import { isClerkRejection } from "../server/clerk";

describe("isClerkRejection", () => {
  it("treats a Clerk token verification failure as a rejected sign-in", () => {
    const err = Object.assign(new Error("bad token"), { name: "TokenVerificationError", reason: "token-expired" });
    expect(isClerkRejection(err)).toBe(true);
  });

  it("recognises a real TokenVerificationError instance (which does not set name)", () => {
    const err = new TokenVerificationError({ reason: "token-expired", message: "expired" });
    expect(isClerkRejection(err)).toBe(true);
  });

  it("does not hide Clerk outages or misconfiguration behind a 401", () => {
    for (const reason of ["jwk-remote-failed-to-load", "jwk-failed-to-resolve", "secret-key-invalid", "jwk-local-missing"]) {
      const err = new TokenVerificationError({ reason, message: "clerk" });
      expect(isClerkRejection(err)).toBe(false);
    }
  });

  it("ignores unrelated errors that merely carry a string reason", () => {
    expect(isClerkRejection(Object.assign(new Error("x"), { reason: "whatever" }))).toBe(false);
  });

  it("treats a missing Clerk user as a rejected sign-in", () => {
    expect(isClerkRejection({ status: 404 })).toBe(true);
  });

  it("does not treat a config or network failure as a rejected sign-in", () => {
    expect(isClerkRejection(new Error("SESSION_SECRET is not configured"))).toBe(false);
    expect(isClerkRejection({ status: 503 })).toBe(false);
    expect(isClerkRejection(null)).toBe(false);
  });
});
