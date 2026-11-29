import { describe, expect, it } from "vitest";

import { cardFields, detailFields, formatValue, isWideField, sourceLine, timestampLine } from "./fields";

const launch = {
  launch_id: 1,
  source_provider: "ll2",
  source_id: "a1b2",
  name: "Artemis IV",
  net: "2028-09-12T04:30:00",
  status: "Scheduled",
  launch_service_provider_id: 4,
  launch_service_provider: "NASA",
  image_url: "https://example.com/a.jpg",
  thumbnail_url: null,
  window_start: "2028-09-12T04:00:00",
  window_end: null,
  created_at: "2026-11-26T18:29:13",
  updated_at: "2026-11-27T09:00:00",
  missions: [{ mission_id: 3 }]
};

describe("formatValue", () => {
  it("formats date-times as UTC and drops empty values", () => {
    expect(formatValue("2028-09-12T04:30:00")).toBe("2028-09-12 04:30 UTC");
    expect(formatValue("2028-09-12T04:30:00Z")).toBe("2028-09-12 04:30 UTC");
    expect(formatValue("Mars")).toBe("Mars");
    expect(formatValue("  ")).toBeNull();
    expect(formatValue(null)).toBeNull();
    expect(formatValue({ a: 1 })).toBeNull();
  });
});

describe("cardFields", () => {
  it("shows the resource's fixed fields, with a dash when empty", () => {
    expect(cardFields(launch, "launches")).toEqual([
      { key: "net", label: "Launch date (NET)", value: "2028-09-12 04:30 UTC" },
      { key: "status", label: "Status", value: "Scheduled" },
      { key: "launch_service_provider", label: "Launch provider", value: "NASA" }
    ]);
    expect(cardFields({ status: null, target_body: "Moon", orbit: null }, "missions")).toEqual([
      { key: "target_body", label: "Target", value: "Moon" },
      { key: "orbit", label: "Orbit", value: "—" },
      { key: "status", label: "Status", value: "—" }
    ]);
    // Launch Library 2 missions have an orbit name but no target
    expect(cardFields({ target_body: null, orbit: "Lunar Orbit" }, "missions").map((field) => field.value)).toEqual([
      "—",
      "Lunar Orbit",
      "—"
    ]);
  });
});

describe("detailFields", () => {
  it("lists the same fields for every record, never internal columns", () => {
    expect(detailFields(launch, "launches")).toEqual([
      { key: "net", label: "Launch date (NET)", value: "2028-09-12 04:30 UTC" },
      { key: "status", label: "Status", value: "Scheduled" },
      { key: "launch_service_provider", label: "Launch provider", value: "NASA" },
      { key: "window_start", label: "Window opens", value: "2028-09-12 04:00 UTC" },
      { key: "window_end", label: "Window closes", value: "—" }
    ]);
    // the provider's id is an internal key; only its name is shown
    expect(detailFields(launch, "launches").map((field) => field.key)).not.toContain("launch_service_provider_id");
    expect(detailFields({}, "agencies").map((field) => field.label)).toEqual(["Abbreviation", "Country"]);
  });
});

describe("metadata lines", () => {
  it("names the source and the record's timestamps", () => {
    expect(sourceLine(launch)).toBe("Source: Launch Library 2 · a1b2");
    expect(timestampLine(launch)).toBe("Added 2026-11-26 18:29 UTC · Updated 2026-11-27 09:00 UTC");
    expect(sourceLine({ source_provider: "dummy", source_id: "ag-101" })).toBe("Source: Dummy · ag-101");
    expect(sourceLine({})).toBeNull();
    expect(timestampLine({ updated_at: "2026-11-27T09:00:00" })).toBe("Updated 2026-11-27 09:00 UTC");
  });
});

describe("isWideField", () => {
  it("gives the description and launch provider a full row, so a launch's window fields share the next one", () => {
    const keys = detailFields({}, "launches").map((field) => field.key);
    expect(keys.filter(isWideField)).toEqual(["launch_service_provider"]);
    // net and status share row 1, the provider fills row 2, the window fields share row 3
    expect(keys).toEqual(["net", "status", "launch_service_provider", "window_start", "window_end"]);
    expect(isWideField("description")).toBe(true);
    expect(isWideField("window_start")).toBe(false);
  });
});
