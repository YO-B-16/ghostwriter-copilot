import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "./crypto";

process.env.AUTH_SECRET =
  "test-secret-value-that-is-long-enough-for-scrypt-32";

describe("settings secret encryption", () => {
  it("round-trips a secret", () => {
    const encrypted = encryptSecret("sk-test-123");
    expect(encrypted).not.toContain("sk-test-123");
    expect(decryptSecret(encrypted)).toBe("sk-test-123");
  });

  it("produces a different ciphertext each time", () => {
    expect(encryptSecret("same")).not.toBe(encryptSecret("same"));
  });

  it("rejects a tampered payload", () => {
    const encrypted = encryptSecret("sk-test-123");
    const [iv, tag, data] = encrypted.split(".");
    const tampered = [iv, tag, `${data.slice(0, -2)}AA`].join(".");
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it("rejects malformed payloads", () => {
    expect(() => decryptSecret("not-a-secret")).toThrow(/malformed/i);
  });
});
