import { describe, expect, it } from "vitest";
import {
  deviceText,
  reportFacts,
  timeZoneLabel,
} from "@/features/feedback/request/report/report-facts";
import { report } from "@/features/feedback/testing/report";

const factOf = (label: string, facts = reportFacts(report())) =>
  facts.find((fact) => fact.label === label);

describe("what the widget sent along", () => {
  it("says on what it happened, in one line", () => {
    expect(deviceText(report())).toBe(
      "Safari 18.2 on macOS, 1440×900 @2x, French, Paris time"
    );
    expect(deviceText({ browser: "Firefox" })).toBe("Firefox");
    expect(deviceText({})).toBeNull();
  });

  it("reads a time zone as a place", () => {
    expect(timeZoneLabel("America/New_York")).toBe("New York time");
    expect(timeZoneLabel(undefined)).toBeNull();
  });

  it("shows what they pointed at, with the code to look for", () => {
    expect(factOf("Pointed at")).toEqual({
      code: {
        isError: false,
        lines: ["ExportButton  src/export-button.tsx:12"],
      },
      label: "Pointed at",
      value: "Export, in Toolbar: “This one”",
    });
  });

  it("falls back to the selector outside a development build", () => {
    const [selection] = report().selections ?? [];
    const plain = selection && {
      ...selection,
      componentStack: [],
      sourceLocation: undefined,
    };
    const facts = reportFacts({ selections: plain ? [plain] : [] });
    expect(factOf("Pointed at", facts)?.code?.lines).toEqual([
      "main > button.export",
    ]);
  });

  it("counts errors and warnings and keeps the messages", () => {
    expect(factOf("Console")).toEqual({
      code: {
        isError: true,
        lines: ["TypeError: blob is null", "Slow frame"],
      },
      label: "Console",
      value: "1 error and 1 warning",
    });
  });

  it("adds what the site sent itself", () => {
    expect(factOf("plan")?.value).toBe("Pro");
  });

  it("is empty for a request nobody sent from the widget", () => {
    expect(reportFacts(undefined)).toEqual([]);
    expect(reportFacts({})).toEqual([]);
  });
});
