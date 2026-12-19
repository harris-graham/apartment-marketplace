import { describe, expect, it } from "vitest";

import { parseApartmentFilter } from "./schema";

describe("parseApartmentFilter", () => {
  it("defaults to page 1 with no filters", () => {
    expect(parseApartmentFilter({})).toEqual({ page: 1 });
  });

  it("parses valid numeric strings", () => {
    expect(parseApartmentFilter({ provinceId: "2", siteId: "5", minPrice: "100", maxPrice: "900", page: "3" })).toEqual({
      provinceId: 2,
      siteId: 5,
      minPrice: 100,
      maxPrice: 900,
      page: 3,
    });
  });

  it("drops invalid fields individually instead of failing", () => {
    expect(parseApartmentFilter({ page: "abc", provinceId: "-4", minPrice: "50" })).toEqual({ page: 1, minPrice: 50 });
  });

  it("treats empty form fields as absent", () => {
    expect(parseApartmentFilter({ provinceId: "", siteId: "", maxPrice: "" })).toEqual({ page: 1, minPrice: undefined });
  });

  it("uses the first value of a repeated parameter", () => {
    expect(parseApartmentFilter({ provinceId: ["3", "9"] })).toEqual({ page: 1, provinceId: 3 });
  });

  it("ignores an inverted price range", () => {
    const filter = parseApartmentFilter({ minPrice: "900", maxPrice: "100" });
    expect(filter.minPrice).toBeUndefined();
    expect(filter.maxPrice).toBeUndefined();
  });
});
