import { describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";

describe("Password hashing", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await bcrypt.hash("Admin@123", 10);
    expect(hash).not.toBe("Admin@123");
    expect(await bcrypt.compare("Admin@123", hash)).toBe(true);
    expect(await bcrypt.compare("WrongPass", hash)).toBe(false);
  });
});
