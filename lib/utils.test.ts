import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("joins truthy class names and drops the rest", () => {
    expect(cn("flex", false, undefined, { "p-4": true, "m-2": false })).toBe("flex p-4");
  });

  it("lets a later utility replace a conflicting one", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });
});
