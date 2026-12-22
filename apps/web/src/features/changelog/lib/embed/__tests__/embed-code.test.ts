import { describe, expect, it } from "vitest";
import {
  embedPrompt,
  reactCode,
  scriptTag,
} from "@/features/changelog/lib/embed/embed-code";
import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";

const KEY = "fb_pub_123";

const look = (fields: Partial<WidgetLook> = {}): WidgetLook => ({
  mode: "card",
  position: "bottom-left",
  primaryColor: "#59724b",
  theme: "auto",
  ...fields,
});

describe("the code to embed", () => {
  it("carries the key and every choice, for a site and for React", () => {
    const tag = scriptTag(look(), KEY);
    expect(tag).toContain('data-public-key="fb_pub_123"');
    expect(tag).toContain('data-position="bottom-left"');
    expect(tag).toContain('data-color="#59724b"');
    const code = reactCode(look(), KEY);
    expect(code).toContain('publicKey="fb_pub_123"');
    expect(code).toContain('position="bottom-left"');
  });

  it("only mentions a corner for the card", () => {
    expect(scriptTag(look({ mode: "popup" }), KEY)).not.toContain("position");
    expect(reactCode(look({ mode: "trigger" }), KEY)).not.toContain("position");
  });

  it("lets the window open by itself, or nobody would ever see it", () => {
    expect(scriptTag(look({ mode: "popup" }), KEY)).toContain(
      'data-auto-open="true"'
    );
    expect(reactCode(look({ mode: "popup" }), KEY)).toContain("autoOpenForNew");
    expect(scriptTag(look(), KEY)).not.toContain("auto-open");
  });

  it("asks an agent for a button only when the look needs one", () => {
    expect(embedPrompt(look(), KEY)).not.toContain("data-reflet-changelog");
    expect(embedPrompt(look({ mode: "trigger" }), KEY)).toContain(
      "data-reflet-changelog"
    );
  });
});
