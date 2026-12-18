import { describe, expect, it } from "vitest";
import { deriveClaimStatus, describeShortfalls, extractClaimCode, parsePackageItems } from "@/lib/aid-claim";

describe("aid claim helpers", () => {
  const items = parsePackageItems("Beras 10 kg + Minyak 2 L + Benih 5 kg");

  it("splits a package spec into named items with standards", () => {
    expect(items).toEqual([
      { name: "Beras", standard: "10 kg" },
      { name: "Minyak", standard: "2 L" },
      { name: "Benih", standard: "5 kg" },
    ]);
    expect(parsePackageItems("10 kg Beras + 2 liter Minyak goreng + 20 m selang + Selimut")).toEqual([
      { name: "Beras", standard: "10 kg" },
      { name: "Minyak goreng", standard: "2 liter" },
      { name: "selang", standard: "20 m" },
      { name: "Selimut", standard: "" },
    ]);
  });

  it("derives the claim status from item marks", () => {
    expect(deriveClaimStatus(["intact", "intact"])).toBe("received_intact");
    expect(deriveClaimStatus(["intact", "short"])).toBe("received_incomplete");
    expect(deriveClaimStatus(["missing", "missing"])).toBe("not_received");
  });

  it("describes only the items that fall short", () => {
    expect(describeShortfalls(items, ["short", "intact", "missing"])).toBe(
      "Beras kurang dari 10 kg. Benih tidak ada, seharusnya 5 kg"
    );
  });

  it("extracts a claim code from plain text or a url", () => {
    expect(extractClaimCode(" skd-p04-14 ")).toBe("SKD-P04-14");
    expect(extractClaimCode("https://saksidana.example/klaim?code=skd-p04-09")).toBe("SKD-P04-09");
  });
});
