import { describe, expect, it } from "vitest";

import { buildExploreSearch, formatOpenFor, parseExploreUrl, parseOpen } from "./url-state";

describe("parseExploreUrl", () => {
  it("reads the search, the resource, the related option, and the open record", () => {
    expect(parseExploreUrl("?in=launches&q=lunar&related=0&open=launches/ll2/aed29ce0-d4e3")).toEqual({
      query: "lunar",
      resource: "launches",
      related: false,
      search: true,
      open: { resource: "launches", provider: "ll2", sourceId: "aed29ce0-d4e3" }
    });
  });

  it("defaults to missions with related records, and no search without q or in", () => {
    expect(parseExploreUrl("?q=jaxa")).toMatchObject({ query: "jaxa", resource: "missions", related: true, search: true });
    expect(parseExploreUrl("")).toMatchObject({ search: false, open: null });
    expect(parseExploreUrl("?related=false&q=x").related).toBe(false);
  });

  it("ignores unknown resources and malformed open values", () => {
    expect(parseExploreUrl("?in=planets&q=x").resource).toBe("missions");
    expect(parseOpen("agencies/44")).toBeNull();
    expect(parseOpen("planets/ll2/44")).toBeNull();
    expect(parseOpen("agencies/ll2/<b>")).toBeNull();
    expect(parseOpen("agencies/dummy/ag-101")).toEqual({ resource: "agencies", provider: "dummy", sourceId: "ag-101" });
  });
});

describe("buildExploreSearch", () => {
  it("leaves defaults out and keeps open readable", () => {
    expect(buildExploreSearch({ search: { query: "jaxa", resource: "missions", related: true }, open: null })).toBe("?q=jaxa");
    expect(
      buildExploreSearch({
        search: { query: "lunar", resource: "launches", related: false },
        open: { resource: "launches", provider: "ll2", sourceId: "aed29ce0" }
      })
    ).toBe("?in=launches&q=lunar&related=0&open=launches/ll2/aed29ce0");
    expect(buildExploreSearch({ search: null, open: null })).toBe("");
  });

  it("keeps an empty missions search as a search", () => {
    const search = buildExploreSearch({ search: { query: "", resource: "missions", related: true }, open: null });
    expect(search).toBe("?q=");
    expect(parseExploreUrl(search).search).toBe(true);
  });

  it("round-trips through parseExploreUrl", () => {
    const search = buildExploreSearch({
      search: { query: '"south pole" -radar', resource: "missions", related: true },
      open: null
    });
    expect(parseExploreUrl(search)).toMatchObject({ query: '"south pole" -radar', resource: "missions", related: true });
  });
});

describe("formatOpenFor", () => {
  it("names a record by its source, or nothing without one", () => {
    expect(formatOpenFor("agencies", { source_provider: "ll2", source_id: "44" })).toBe("agencies/ll2/44");
    expect(formatOpenFor("agencies", { source_id: "44" })).toBe("");
  });
});
