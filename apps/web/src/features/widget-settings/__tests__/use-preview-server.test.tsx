import { render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WidgetDraft } from "@/features/widget-settings/lib/widget-draft";
import { usePreviewServer } from "@/features/widget-settings/preview/use-preview-server";

const PATH = "/api/v1/feedback/list";

const draftWith = (title: string): WidgetDraft => ({
  answers: { [PATH]: JSON.stringify([title]) },
  kind: "changelog",
  look: {
    mode: "card",
    position: "bottom-right",
    primaryColor: "#59724b",
    theme: "auto",
  },
});

const askServer = async () => {
  const response = await fetch(PATH);
  return response.text();
};

/** Asks as soon as it is on the page, like the real widgets. */
function Widget() {
  const [answer, setAnswer] = useState("");
  useEffect(() => {
    void askServer().then(setAnswer);
  }, []);
  return <output>{answer}</output>;
}

function Frame({ title }: { title: string }) {
  usePreviewServer(draftWith(title));
  return <Widget key={title} />;
}

describe("usePreviewServer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("answers the first request of a widget, also after an edit", async () => {
    const { rerender } = render(<Frame title="Dark mode" />);
    expect(await screen.findByText('["Dark mode"]')).toBeInTheDocument();
    rerender(<Frame title="Offline mode" />);
    expect(await screen.findByText('["Offline mode"]')).toBeInTheDocument();
  });

  it("gives the page its own fetch back", () => {
    const realFetch = vi.fn();
    vi.stubGlobal("fetch", realFetch);
    const { unmount } = render(<Frame title="Dark mode" />);
    expect(window.fetch).not.toBe(realFetch);
    unmount();
    expect(window.fetch).toBe(realFetch);
  });
});
