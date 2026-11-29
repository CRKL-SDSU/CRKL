import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SourceLine } from "./source-line";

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

  it("shows plain text for missions, which have no page in the API", () => {
    const { container } = render(<SourceLine record={{ source_provider: "ll2", source_id: "155" }} resource="missions" />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(container).toHaveTextContent("Source: Launch Library 2 · 155");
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
