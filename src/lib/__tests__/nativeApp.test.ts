import { describe, expect, it } from "vitest";
import { NATIVE_AUTH_CALLBACK, isNativeApp, parseAuthCallback } from "../nativeApp";

describe("parseAuthCallback", () => {
  it("reads implicit-flow tokens from the fragment", () => {
    const r = parseAuthCallback(
      `${NATIVE_AUTH_CALLBACK}#access_token=a1&refresh_token=r1&token_type=bearer`,
    );
    expect(r).toMatchObject({ accessToken: "a1", refreshToken: "r1", code: null, error: null });
  });

  it("reads a PKCE code from the query", () => {
    expect(parseAuthCallback(`${NATIVE_AUTH_CALLBACK}?code=abc`).code).toBe("abc");
  });

  it("reports provider errors", () => {
    const r = parseAuthCallback(
      `${NATIVE_AUTH_CALLBACK}#error=access_denied&error_description=User+cancelled`,
    );
    expect(r.error).toBe("User cancelled");
  });
});

describe("isNativeApp", () => {
  it("is false in a normal browser or on the server", () => {
    expect(isNativeApp()).toBe(false);
  });
});
