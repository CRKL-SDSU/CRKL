import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ExplorePage from "./page";

describe("ExplorePage", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    // the page mirrors its state into the URL; start each test from a plain /explore
    window.history.replaceState(null, "", "/explore");
  });

  it("enables related search by default and sends the selected mode", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ count: 0, results: [] }), { status: 200 })
      );

    render(<ExplorePage />);

    const toggle = screen.getByRole("checkbox", {
      name: /include related records/i
    });
    expect(toggle).toBeChecked();

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Mars" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0][0]).toContain("related=true");
  });

  it("supports exact-table-only searches when related search is disabled", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ count: 0, results: [] }), { status: 200 })
      );

    render(<ExplorePage />);
    fireEvent.click(
      screen.getByRole("checkbox", { name: /include related records/i })
    );
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0][0]).toContain("related=false");
  });

  it("shows the total number of matches, not only the records on the page", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ count: 164, results: [{ launch_id: 1, name: "Test Launch" }] }),
        { status: 200 }
      )
    );

    render(<ExplorePage />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "lunar" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("164 results for “lunar”")).toBeInTheDocument();
    expect(screen.getByText("Showing the first 1")).toBeInTheDocument();
  });

  it("searches by tag when a tag on a result card is clicked", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            count: 1,
            results: [
              { mission_id: 1, name: "Lunar Scout", tags: [{ tag_id: 4, name: "ocean worlds" }] }
            ]
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ count: 0, results: [] }), { status: 200 })
      );

    render(<ExplorePage />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("button", { name: "#ocean worlds" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const url = new URL(String(fetchMock.mock.calls[1][0]), "http://localhost");
    expect(url.pathname).toBe("/api/v1/missions");
    expect(url.searchParams.get("search")).toBe('tag:"ocean worlds"');
    expect(screen.getByRole("searchbox")).toHaveValue('tag:"ocean worlds"');
  });

  it("shows a card's thumbnail without listing the image fields as details", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          count: 1,
          results: [
            {
              launch_id: 7,
              name: "Night Owls",
              image_url: "https://example.com/full.jpg",
              thumbnail_url: "https://example.com/small.jpg",
              image_credit: "Rocket Lab",
              image_license: "Unknown",
              source_provider: "ll2",
              source_id: "e3df2ecd"
            }
          ]
        }),
        { status: 200 }
      )
    );

    const { container } = render(<ExplorePage />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByText("Night Owls");

    expect(container.querySelector(".result-card img")).toHaveAttribute("src", "https://example.com/small.jpg");
    const card = container.querySelector(".result-card")!;
    expect(card.textContent).not.toContain("example.com");
    expect(card.textContent).not.toContain("Rocket Lab");
    expect(card.querySelector(".result-source")).toHaveTextContent("Source: Launch Library 2 · e3df2ecd");
  });

  it("shows the API's message for a malformed query", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ detail: "A parenthesis is missing a closing ')'." }), {
        status: 400
      })
    );

    render(<ExplorePage />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "(mars" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("A parenthesis is missing a closing ')'.")).toBeInTheDocument();
  });

  it("adds a tag from the mission detail view", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ count: 1, results: [{ mission_id: 1, name: "Lunar Scout", tags: [] }] }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ mission_id: 1, name: "Lunar Scout", tags: [] }), {
          status: 200
        })
      )
      .mockResolvedValue(
        new Response(JSON.stringify({ tags: [{ tag_id: 9, name: "moon" }], results: [] }), {
          status: 201
        })
      );

    render(<ExplorePage />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("button", { name: /Lunar Scout/i }));
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveTextContent("No tags yet."));

    fireEvent.change(screen.getByRole("combobox", { name: "New tag" }), {
      target: { value: "Moon" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Add tag" }));

    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent("#moon")
    );
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    expect(String(post?.[0])).toBe("/api/v1/missions/1/tags");
    expect(post?.[1]?.body).toBe(JSON.stringify({ name: "Moon" }));
  });

  it("shows a dash for a mission without a status", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            count: 1,
            results: [{ mission_id: 1, name: "Real Mission", status: null }]
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ mission_id: 1, name: "Real Mission", status: null, agencies: [] }),
          { status: 200 }
        )
      );

    render(<ExplorePage />);
    fireEvent.click(screen.getByRole("button", { name: "Missions" }));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("button", { name: /Real Mission/i }));

    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog).toHaveTextContent("Status—"));
    expect(dialog).not.toHaveTextContent("mission id");
  });

  it("opens a record overlay and navigates to a related record", async () => {
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            count: 1,
            results: [{ launch_id: 7, name: "Test Launch" }]
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            launch_id: 7,
            name: "Test Launch",
            missions: [{ mission_id: 3, name: "Test Mission" }]
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ mission_id: 3, name: "Test Mission", agencies: [] }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ launch_id: 7, name: "Test Launch", missions: [] }), {
          status: 200
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ mission_id: 3, name: "Test Mission", agencies: [] }), {
          status: 200
        })
      );

    render(<ExplorePage />);
    fireEvent.click(screen.getByRole("button", { name: "Launches" }));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(screen.getByText("Test Launch")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /Test Launch/i }));
    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent("Test Mission")
    );
    expect(fetchMock.mock.calls[1][0]).toContain("/launches/7");
    // a related record reads as something to open: a tooltip and an arrow
    const related = screen.getByRole("button", { name: /Test Mission/i });
    expect(related).toHaveAttribute("title", "Open Test Mission");
    expect(related.querySelector(".related-arrow")).toHaveTextContent("→");

    fireEvent.click(related);
    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent("mission detail")
    );
    expect(fetchMock.mock.calls[2][0]).toContain("/missions/3");
    // an empty related list says so instead of showing a bare heading;
    // the header says "mission detail" while the record is still loading, so wait for it
    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent("None recorded.")
    );

    fireEvent.click(screen.getByRole("button", { name: /Previous detail/i }));
    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent("Test Launch")
    );
    expect(fetchMock.mock.calls[3][0]).toContain("/launches/7");
    expect(screen.getByRole("button", { name: /Next detail/i })).not.toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Next detail/i }));
    await waitFor(() =>
      expect(screen.getByRole("dialog")).toHaveTextContent("Test Mission")
    );
    expect(fetchMock.mock.calls[4][0]).toContain("/missions/3");
  });

  it("closes the detail overlay with Escape", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            count: 1,
            results: [{ launch_id: 7, name: "Test Launch" }]
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ launch_id: 7, name: "Test Launch", missions: [] }),
          { status: 200 }
        )
      );

    render(<ExplorePage />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(screen.getByText("Test Launch")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Test Launch/i }));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeInTheDocument());

    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  });

  it("links to the project website from the footer", () => {
    render(<ExplorePage />);

    expect(screen.getByRole("link", { name: "About Us" })).toHaveAttribute(
      "href",
      "https://crkl-sdsu.github.io/CRKL/"
    );
  });

  it("puts the search and the open record into the URL", async () => {
    vi.spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ count: 1, results: [{ agency_id: 7, name: "NASA", source_provider: "ll2", source_id: "44" }] }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ agency_id: 7, name: "NASA", source_provider: "ll2", source_id: "44", missions: [] }),
          { status: 200 }
        )
      );

    render(<ExplorePage />);
    fireEvent.click(screen.getByRole("button", { name: "Agencies" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "jaxa" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(window.location.search).toBe("?in=agencies&q=jaxa&related=0"));

    fireEvent.click(await screen.findByRole("button", { name: /NASA/ }));
    await waitFor(() => expect(window.location.search).toBe("?in=agencies&q=jaxa&related=0&open=agencies/ll2/44"));

    fireEvent.click(screen.getByRole("button", { name: "Close details" }));
    await waitFor(() => expect(window.location.search).toBe("?in=agencies&q=jaxa&related=0"));
  });

  it("restores a shared search and opens the shared record by its source ID", async () => {
    window.history.replaceState(null, "", "/explore?in=launches&q=lunar&related=0&open=launches/ll2/aed29ce0");
    const fetchMock = vi
      .spyOn(global, "fetch")
      .mockImplementation(async (input) => {
        const url = new URL(String(input), "http://localhost");
        if (url.pathname === "/api/v1/launches/9") {
          return new Response(JSON.stringify({ launch_id: 9, name: "Saturn V | Apollo 11", source_provider: "ll2", source_id: "aed29ce0", missions: [] }), { status: 200 });
        }
        if (url.searchParams.get("source_id") === "aed29ce0") {
          return new Response(JSON.stringify({ count: 1, results: [{ launch_id: 9 }] }), { status: 200 });
        }
        return new Response(JSON.stringify({ count: 0, results: [] }), { status: 200 });
      });

    render(<ExplorePage />);

    await waitFor(() => expect(screen.getByRole("dialog")).toHaveTextContent("Saturn V | Apollo 11"));
    expect(screen.getByRole("searchbox")).toHaveValue("lunar");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Launches" })).toHaveAttribute("aria-pressed", "true");

    const urls = fetchMock.mock.calls.map(([input]) => new URL(String(input), "http://localhost"));
    const searchCall = urls.find((url) => url.pathname === "/api/v1/launches" && url.searchParams.get("search") === "lunar");
    expect(searchCall?.searchParams.get("related")).toBe("false");
    const lookup = urls.find((url) => url.searchParams.get("source_id") === "aed29ce0");
    expect(lookup?.searchParams.get("source_provider")).toBe("ll2");
  });

  it("says so when a shared record isn't in the catalog", async () => {
    window.history.replaceState(null, "", "/explore?q=apollo&open=agencies/ll2/99999");
    vi.spyOn(global, "fetch").mockImplementation(
      async () => new Response(JSON.stringify({ count: 0, results: [] }), { status: 200 })
    );

    render(<ExplorePage />);

    await waitFor(() => expect(screen.getByRole("dialog")).toHaveTextContent("isn't in the catalog"));
    expect(screen.getByRole("dialog")).toHaveTextContent("Record unavailable");
    // the shared link stays in the address bar
    expect(window.location.search).toBe("?q=apollo&open=agencies/ll2/99999");
  });
});
