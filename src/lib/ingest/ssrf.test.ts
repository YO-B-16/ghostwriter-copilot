import { describe, expect, it } from "vitest";
import { assertPublicUrl, isPrivateAddress } from "./ssrf";

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "::ffff:127.0.0.1",
  ])("treats %s as private", (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each(["8.8.8.8", "1.1.1.1", "172.32.0.1", "2001:4860:4860::8888"])(
    "treats %s as public",
    (address) => {
      expect(isPrivateAddress(address)).toBe(false);
    },
  );
});

describe("assertPublicUrl", () => {
  it("rejects non-http schemes", async () => {
    await expect(assertPublicUrl("file:///etc/passwd")).rejects.toThrow(/http/i);
    await expect(assertPublicUrl("ftp://example.com")).rejects.toThrow(/http/i);
  });

  it("rejects credentials in the URL", async () => {
    await expect(
      assertPublicUrl("https://user:pass@example.com"),
    ).rejects.toThrow(/credentials/i);
  });

  it("rejects local hostnames", async () => {
    await expect(assertPublicUrl("http://localhost:3000")).rejects.toThrow(
      /not allowed/i,
    );
    await expect(assertPublicUrl("http://service.internal")).rejects.toThrow(
      /not allowed/i,
    );
  });

  it("rejects private IP literals without a DNS lookup", async () => {
    await expect(assertPublicUrl("http://127.0.0.1")).rejects.toThrow(/private/i);
    await expect(assertPublicUrl("http://169.254.169.254/latest/meta-data")).rejects.toThrow(
      /private/i,
    );
  });

  it("rejects invalid URLs", async () => {
    await expect(assertPublicUrl("not a url")).rejects.toThrow(/invalid/i);
  });
});
