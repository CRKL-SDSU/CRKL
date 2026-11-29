"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Resource, formatValue, sourceParts } from "./fields";
import { ll2Url } from "./prompt";

// why a Launch Library 2 mission's ID isn't a link, and why a mission name can appear twice
export const LL2_MISSION_NOTE =
  "Launch Library 2 keeps missions inside launches. A mission has no API page of its own, " +
  "so open one of its launches above to see its data there. Each launch carries its own mission record, " +
  "so a mission can appear twice: Apollo 11 has one for its launch from Earth and one for its liftoff from the Moon.";

// a small [?] that opens a short note over the panel
function NoteButton({ note }: { note: string }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLSpanElement>(null);
  const noteId = useId();

  // close when clicking anywhere else
  useEffect(() => {
    if (!open) return;
    function closeOutside(event: MouseEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, [open]);

  return (
    <span
      className="source-note"
      onKeyDown={(event) => {
        // Escape closes only the note, not the detail panel around it
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
      ref={wrapper}
    >
      <button
        aria-controls={open ? noteId : undefined}
        aria-expanded={open}
        aria-label="Why this ID has no link"
        className="source-note-button"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        [?]
      </button>
      {open && (
        <span className="source-note-popup" id={noteId} role="note">
          {note}
        </span>
      )}
    </span>
  );
}

// "Source: Launch Library 2 · 44", with the ID linking to the record in the Launch Library 2 API
// for agencies, spacecraft, and launches; missions have no page of their own there, so they get a [?] instead
export function SourceLine({ record, resource }: { record: Record<string, unknown>; resource: Resource }) {
  const parts = sourceParts(record);
  if (!parts) return null;
  const url = ll2Url(record, resource);
  const isLl2Mission = resource === "missions" && formatValue(record.source_provider) === "ll2";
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
      {isLl2Mission && <NoteButton note={LL2_MISSION_NOTE} />}
    </span>
  );
}
