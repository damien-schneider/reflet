import { render, waitFor } from "@testing-library/react";
import { useEffect } from "react";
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

interface FrameProps {
  /** Somebody asks as soon as a widget is on the page, like the real ones. */
  onWidget?: () => void;
  title: string;
}

function Widget({ onWidget }: Pick<FrameProps, "onWidget">) {
  useEffect(() => {
    onWidget?.();
  }, [onWidget]);
  return null;
}

function Frame({ onWidget, title }: FrameProps) {
  usePreviewServer(draftWith(title));
  return <Widget key={title} onWidget={onWidget} />;
}

describe("usePreviewServer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("answers the first request of a widget, also after an edit", async () => {
    const answers: string[] = [];
    const ask = async () => {
      const response = await fetch(PATH);
      answers.push(await response.text());
    };
    const { rerender } = render(<Frame onWidget={ask} title="Dark mode" />);
    await waitFor(() => expect(answers).toEqual(['["Dark mode"]']));
    rerender(<Frame onWidget={ask} title="Offline mode" />);
    await waitFor(() => expect(answers.at(-1)).toBe('["Offline mode"]'));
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
