import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PostedPictures, PostedText } from "@/components/written/posted-text";

const OURS = "https://test.convex.cloud/api/storage/abc";
const THEIRS = "https://tracker.example.com/pixel.png";

describe("PostedText", () => {
  it("links to a picture on somebody else’s server instead of loading it", () => {
    const { container } = render(
      <PostedText by="customer" text={`Look: ![The menu](${THEIRS})`} />
    );
    expect(container.querySelector("img")).toBeNull();
    expect(
      screen.getByRole("link", { name: "The menu (tracker.example.com)" })
    ).toHaveAttribute("href", THEIRS);
  });

  it("shows a picture that was uploaded here", () => {
    render(<PostedText by="visitor" text={`![The menu](${OURS})`} />);
    expect(screen.getByRole("img", { name: "The menu" })).toHaveAttribute(
      "src",
      OURS
    );
  });

  it("shows what the team linked to", () => {
    render(<PostedText by="team" text={`![The menu](${THEIRS})`} />);
    expect(screen.getByRole("img", { name: "The menu" })).toBeVisible();
  });

  it("treats an import or a key as somebody from outside", () => {
    const { container } = render(
      <PostedText by="cli" text={`![](${THEIRS})`} />
    );
    expect(container.querySelector("img")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Picture (tracker.example.com)" })
    ).toBeVisible();
  });

  it("never puts a link inside a link", () => {
    render(
      <PostedText
        by="customer"
        text={`[![The menu](${THEIRS})](https://example.com/page)`}
      />
    );
    const link = screen.getByRole("link", { name: "The menu" });
    expect(link).toHaveAttribute("href", "https://example.com/page");
    expect(link.querySelector("a")).toBeNull();
  });

  it("finds pictures in lists, quotes and marks too", () => {
    const { container } = render(
      <PostedText
        by="customer"
        text={`- **![One](${THEIRS})**\n\n> ![Two](${THEIRS})\n\n# ![Three](${THEIRS})`}
      />
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });

  it("links to a video on somebody else’s server", () => {
    const { container } = render(
      <PostedText
        by="customer"
        text={'<video src="https://tracker.example.com/a.mp4"></video>'}
      />
    );
    expect(container.querySelector("video")).toBeNull();
    expect(
      screen.getByRole("link", { name: "https://tracker.example.com/a.mp4" })
    ).toBeVisible();
  });
});

describe("PostedPictures", () => {
  it("lists a file from elsewhere without loading it", () => {
    const { container } = render(
      <PostedPictures by="customer" urls={[OURS, THEIRS]} />
    );
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Picture 2 (tracker.example.com)" })
    ).toHaveAttribute("href", THEIRS);
  });

  it("shows every picture of the team", () => {
    const { container } = render(
      <PostedPictures by="team" urls={[OURS, THEIRS]} />
    );
    expect(container.querySelectorAll("img")).toHaveLength(2);
  });
});
