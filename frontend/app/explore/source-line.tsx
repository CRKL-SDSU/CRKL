import { Resource, sourceParts } from "./fields";
import { ll2Url } from "./prompt";

// "Source: Launch Library 2 · 44", with the ID linking to the record in the Launch Library 2 API
// for agencies, spacecraft, and launches; missions have no page of their own there
export function SourceLine({ record, resource }: { record: Record<string, unknown>; resource: Resource }) {
  const parts = sourceParts(record);
  if (!parts) return null;
  const url = ll2Url(record, resource);
  return (
    <span className="source-line">
      Source: {parts.name}
      {parts.name && parts.id && " · "}
      {parts.id &&
        (url ? (
          <a href={url} rel="noopener noreferrer" target="_blank" title="Open this record in the Launch Library 2 API (JSON)">
            {parts.id}
          </a>
        ) : (
          parts.id
        ))}
    </span>
  );
}
