import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { assertSameOriginIfCookieMutation } from "@/lib/auth";
import { ApiError, handleApiError, parseJsonBody } from "@/lib/api-error";
import { changePasswordSchema } from "@/lib/validators";

describe("Security hardening & error handling", () => {
  it("enforces strong password rules and confirmation match", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPass123",
        newPassword: "NewPass456",
        confirmPassword: "NewPass456",
      }).success
    ).toBe(true);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPass123",
        newPassword: "short",
        confirmPassword: "short",
      }).success
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPass123",
        newPassword: "NewPass456",
        confirmPassword: "Mismatch456",
      }).success
    ).toBe(false);
  });

  it("blocks cross-origin cookie-authenticated mutations (CSRF guard)", () => {
    const badReq = new NextRequest("http://localhost:3000/api/students", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example.com",
      },
    });
    expect(() => assertSameOriginIfCookieMutation(badReq)).toThrow(ApiError);

    const okReq = new NextRequest("http://localhost:3000/api/students", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });
    expect(() => assertSameOriginIfCookieMutation(okReq)).not.toThrow();

    const getReq = new NextRequest("http://localhost:3000/api/students", {
      method: "GET",
      headers: {
        host: "localhost:3000",
        origin: "https://external.example.com",
      },
    });
    expect(() => assertSameOriginIfCookieMutation(getReq)).not.toThrow();
  });

  it("returns 400 INVALID_JSON on malformed JSON payloads", async () => {
    const malformedReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: "{bad json",
      headers: { "Content-Type": "application/json" },
    });

    await expect(parseJsonBody(malformedReq)).rejects.toThrow(ApiError);
    const res = handleApiError(
      new ApiError(400, "Invalid JSON request body.", "INVALID_JSON")
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("INVALID_JSON");
  });
});
