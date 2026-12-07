import { describe, expect, it } from "vitest";
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/lib/jwt";

describe("JWT utilities", () => {
  it("signs and verifies an access token with role and subject", async () => {
    const token = await signAccessToken({
      sub: "user-123",
      email: "admin@studentos.edu",
      name: "Dr. Kavinda Silva",
      role: "ADMIN",
    });

    const payload = await verifyAccessToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe("user-123");
    expect(payload?.role).toBe("ADMIN");
    expect(payload?.email).toBe("admin@studentos.edu");
  });

  it("signs and verifies a refresh token with jti", async () => {
    const token = await signRefreshToken("user-456", "jti-abc");
    const payload = await verifyRefreshToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe("user-456");
    expect(payload?.jti).toBe("jti-abc");
    expect(payload?.type).toBe("refresh");
  });

  it("rejects tampered or malformed tokens", async () => {
    expect(await verifyAccessToken("not-a-jwt")).toBeNull();
    expect(await verifyRefreshToken("invalid.token.signature")).toBeNull();
  });

  it("does not accept an access token as a refresh token", async () => {
    const access = await signAccessToken({
      sub: "user-1",
      email: "student@studentos.edu",
      name: "Amara Perera",
      role: "STUDENT",
    });
    expect(await verifyRefreshToken(access)).toBeNull();
  });
});
