import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/money";

describe("formatMoney", () => {
  it("formats Kenyan shillings", () => {
    expect(formatMoney(15470)).toContain("15,470");
  });
});
