import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { generateToken, safeEqual, sha256Hex } from "../../src/utils/crypto";

describe("utils/crypto", () => {
  describe("generateToken", () => {
    it("is URL-safe base64 (no +, /, =) so it can live in a link", () => {
      for (let i = 0; i < 50; i++) assert.match(generateToken(), /^[A-Za-z0-9_-]+$/);
    });

    it("encodes at least 32 random bytes by default (BRD: >= 32 bytes)", () => {
      // 32 bytes -> 43 base64url chars
      assert.equal(Buffer.from(generateToken(), "base64url").length, 32);
    });

    it("respects a custom byte length", () => {
      assert.equal(Buffer.from(generateToken(48), "base64url").length, 48);
    });

    it("never repeats", () => {
      const tokens = new Set(Array.from({ length: 1000 }, () => generateToken()));
      assert.equal(tokens.size, 1000);
    });
  });

  describe("sha256Hex", () => {
    it("matches the known SHA-256 test vector", () => {
      assert.equal(sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    });

    it("is deterministic and 64 hex chars", () => {
      assert.equal(sha256Hex("token"), sha256Hex("token"));
      assert.match(sha256Hex("token"), /^[0-9a-f]{64}$/);
    });
  });

  describe("safeEqual", () => {
    it("is true only for identical strings", () => {
      assert.equal(safeEqual("abc", "abc"), true);
      assert.equal(safeEqual("abc", "abd"), false);
    });

    it("is false (not a throw) when lengths differ", () => {
      assert.equal(safeEqual("abc", "abcd"), false);
    });
  });
});
