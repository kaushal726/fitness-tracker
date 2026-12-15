import { describe, expect, it } from "vitest";
import { searchFood } from "./search.ts";
import { normalizeForSearch } from "./text.ts";

const names = (query: string, limit = 6) => searchFood(query, { limit }).map((f) => f.name);

describe("search reads the way a person types", () => {
  it("does not take kali mirch (black pepper) for a chilli", () => {
    expect(normalizeForSearch("Kali Mirch Chicken")).toBe(normalizeForSearch("kalimirch chicken"));
    expect(normalizeForSearch("kali mirch")).toBe("black pepper");
    for (const query of ["chilli soya chunks", "chilly paneer", "chilli potato", "chilli chicken"]) {
      expect(names(query).filter((n) => /kali mirch/i.test(n)), query).toEqual([]);
    }
  });

  it("still finds the black pepper dishes by kali mirch", () => {
    expect(names("kali mirch chicken", 3)).toContain("Chicken Kali Mirch");
    expect(names("kali mirch", 3)).toContain("Black Pepper");
  });

  it("keeps mirch and mirchi as a chilli", () => {
    expect(normalizeForSearch("hari mirch")).toBe("hari chilli");
    expect(names("hari mirch", 3)).toContain("Green Chilli");
  });

  it("treats a plural like its singular when a word has another spelling", () => {
    expect(names("chapatis", 3)).toContain("Roti");
    expect(names("rotis", 3)).toContain("Roti");
  });

  it("does not read the fish rawas as a plural of rawa", () => {
    expect(normalizeForSearch("rawas")).toBe("rawas");
  });

  it("puts the plain food first when the query is the singular of its name", () => {
    expect(names("veg momo", 1)).toEqual(["Veg Momos (Steamed)"]);
    expect(names("cashew", 1)).toEqual(["Cashews"]);
  });

  it("finds soya chilli however it is spelled", () => {
    for (const query of ["soya chilli", "soyabean chilly", "soya nuggets chilli", "chili soya"]) {
      expect(names(query, 2), query).toContain("Chilli Soya Chunks (Dry)");
    }
  });

  it("finds the soya chaap starters", () => {
    expect(names("chilli soya chaap", 1)).toEqual(["Chilli Soya Chaap (Dry)"]);
    expect(names("soya chaap manchurian", 2)).toEqual(["Soya Chaap Manchurian (Dry)", "Soya Chaap Manchurian (Gravy)"]);
    expect(names("soya chaap 65", 1)).toEqual(["Soya Chaap 65 (Dry)"]);
  });
});
