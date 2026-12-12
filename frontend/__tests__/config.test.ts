import { describe, expect, it } from "vitest";

import { requireEnv } from "@/lib/config";

describe("requireEnv", () => {
  it("returns a set value", () => expect(requireEnv("X", "v")).toBe("v"));
  it("throws when missing", () => expect(() => requireEnv("X", undefined)).toThrow("Missing required"));
  it("throws when blank", () => expect(() => requireEnv("X", "  ")).toThrow("X"));
});
