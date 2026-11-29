import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LL2_MISSION_NOTE, SourceLine } from "./source-line";

describe("SourceLine", () => {
  afterEach(cleanup);

  it("links a Launch Library 2 ID to the record in the API, in a new tab", () => {
    render(<SourceLine record={{ source_provider: "ll2", source_id: "44" }} resource="agencies" />);

    const link = screen.getByRole("link", { name: "44" });
    expect(link).toHaveAttribute("href", "https://ll.thespacedevs.com/2.3.0/agencies/44/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link.parentElement).toHaveTextContent("Source: Launch Library 2 · 44");
  });

  it("links launch UUIDs and spacecraft IDs too", () => {
    render(
      <>
        <SourceLine record={{ source_provider: "ll2", source_id: "aed29ce0-d4e3-4177-b286-d186c7b21354" }} resource="launches" />
        <SourceLine record={{ source_provider: "ll2", source_id: "1" }} resource="spacecraft" />
      </>
    );

    expect(screen.getByRole("link", { name: "aed29ce0-d4e3-4177-b286-d186c7b21354" })).toHaveAttribute(
      "href",
      "https://ll.thespacedevs.com/2.3.0/launches/aed29ce0-d4e3-4177-b286-d186c7b21354/"
    );
    expect(screen.getByRole("link", { name: "1" })).toHaveAttribute(
      "href",
      "https://ll.thespacedevs.com/2.3.0/spacecraft/1/"
    );
  });

  it("shows a mission ID as plain text, with a [?] that opens a note on why", () => {
    const { container } = render(<SourceLine record={{ source_provider: "ll2", source_id: "155" }} resource="missions" />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelector(".source-line")).toHaveTextContent("Source: Launch Library 2 · 155[?]");
    const button = screen.getByRole("button", { name: "Why this ID has no link" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("note")).toBeNull();

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("note")).toHaveTextContent(LL2_MISSION_NOTE);
    expect(LL2_MISSION_NOTE).toContain("no API page of its own");
    expect(LL2_MISSION_NOTE).toContain("Apollo 11");

    fireEvent.click(button);
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("closes the note with Escape without letting the key reach the panel", () => {
    const onPanelKey = vi.fn();
    render(
      <div onKeyDown={onPanelKey}>
        <SourceLine record={{ source_provider: "ll2", source_id: "155" }} resource="missions" />
      </div>
    );
    const button = screen.getByRole("button", { name: "Why this ID has no link" });
    fireEvent.click(button);

    fireEvent.keyDown(button, { key: "Escape" });
    expect(screen.queryByRole("note")).toBeNull();
    expect(onPanelKey).not.toHaveBeenCalled();
  });

  it("closes the note when clicking elsewhere", () => {
    render(<SourceLine record={{ source_provider: "ll2", source_id: "155" }} resource="missions" />);
    fireEvent.click(screen.getByRole("button", { name: "Why this ID has no link" }));

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("adds the [?] only to Launch Library 2 missions", () => {
    render(
      <>
        <SourceLine record={{ source_provider: "ll2", source_id: "44" }} resource="agencies" />
        <SourceLine record={{ source_provider: "dummy", source_id: "ms-1" }} resource="missions" />
      </>
    );

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows plain text for the sample data", () => {
    const { container } = render(<SourceLine record={{ source_provider: "dummy", source_id: "ag-101" }} resource="agencies" />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(container).toHaveTextContent("Source: Dummy · ag-101");
  });

  it("renders nothing without a source", () => {
    const { container } = render(<SourceLine record={{}} resource="agencies" />);
    expect(container).toBeEmptyDOMElement();
  });
});
