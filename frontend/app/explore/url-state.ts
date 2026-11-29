// The explore page's state in its URL, so a search or an open record can be shared:
//   /explore?q=jaxa                      search missions for "jaxa"
//   /explore?in=launches&q=lunar&related=0
//   /explore?in=agencies&open=agencies/ll2/44
// "open" names a record by its source and source ID, which stay the same on every
// database that loaded the same data, unlike the database's own IDs.

import type { Resource } from "./fields";

export type OpenTarget = { resource: Resource; provider: string; sourceId: string };
export type ExploreUrlState = {
  query: string;
  resource: Resource;
  related: boolean;
  // whether the URL asks for a search at all (a q or in parameter)
  search: boolean;
  open: OpenTarget | null;
};

const RESOURCES: Resource[] = ["missions", "agencies", "spacecraft", "launches"];
const SOURCE_PART = /^[\w-]{1,50}$/;

function asResource(value: string | null): Resource | null {
  return value && (RESOURCES as string[]).includes(value) ? (value as Resource) : null;
}

// "agencies/ll2/44" -> { resource: "agencies", provider: "ll2", sourceId: "44" }
export function parseOpen(value: string | null): OpenTarget | null {
  const parts = (value ?? "").split("/");
  if (parts.length !== 3) return null;
  const resource = asResource(parts[0]);
  const [, provider, sourceId] = parts;
  if (!resource || !SOURCE_PART.test(provider) || !SOURCE_PART.test(sourceId)) return null;
  return { resource, provider, sourceId };
}

export function formatOpen(target: OpenTarget) {
  return `${target.resource}/${target.provider}/${target.sourceId}`;
}

// the record's own source, if it has one that a link can name
export function openTargetFor(resource: Resource, record: Record<string, unknown>): OpenTarget | null {
  const provider = typeof record.source_provider === "string" ? record.source_provider : "";
  const sourceId = typeof record.source_id === "string" ? record.source_id : "";
  if (!SOURCE_PART.test(provider) || !SOURCE_PART.test(sourceId)) return null;
  return { resource, provider, sourceId };
}

// "agencies/ll2/44" for an open record, or "" if it has no source a link can name
export function formatOpenFor(resource: Resource, record: Record<string, unknown>) {
  const target = openTargetFor(resource, record);
  return target ? formatOpen(target) : "";
}

export function parseExploreUrl(search: string): ExploreUrlState {
  const params = new URLSearchParams(search);
  const related = params.get("related");
  return {
    query: params.get("q") ?? "",
    resource: asResource(params.get("in")) ?? "missions",
    related: !(related === "0" || related === "false"),
    search: params.has("q") || params.has("in"),
    open: parseOpen(params.get("open"))
  };
}

// the query string for the current state; defaults are left out to keep links short
export function buildExploreSearch(state: {
  search: { query: string; resource: Resource; related: boolean } | null;
  open: OpenTarget | null;
}) {
  const params = new URLSearchParams();
  if (state.search) {
    if (state.search.resource !== "missions") params.set("in", state.search.resource);
    if (state.search.query) params.set("q", state.search.query);
    if (!state.search.related) params.set("related", "0");
    // a search for everything in missions still needs a parameter, so the link searches
    if (params.size === 0) params.set("q", "");
  }
  if (state.open) params.set("open", formatOpen(state.open));
  const text = params.toString();
  // keep "/" readable in open=agencies/ll2/44
  return text ? `?${text.replaceAll("%2F", "/")}` : "";
}
