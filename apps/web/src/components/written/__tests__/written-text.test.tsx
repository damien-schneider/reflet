import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WrittenText } from "@/components/written/written-text";

describe("WrittenText", () => {
  it("is all there in the page the server sends", () => {
    const html = renderToStaticMarkup(
      <WrittenText text={"# New\n\nFaster **search**\n\n- One\n- Two"} />
    );
    expect(html).toContain("Faster <strong>search</strong>");
    expect(html).toContain("One");
  });

  it("starts its headings under the page's own", () => {
    render(<WrittenText headingLevel={3} text={"# New\n\n## Search"} />);
    expect(
      screen.getByRole("heading", { level: 3, name: "New" })
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 4, name: "Search" })
    ).toBeVisible();
  });

  it("opens links apart, without telling where the reader came from", () => {
    render(<WrittenText text="[Docs](https://docs.example.com)" />);
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener noreferrer");
  });

  it("keeps the lines somebody typed in a plain field", () => {
    const { container } = render(
      <WrittenText keepsLines text={"First line\nSecond line\n\nApart"} />
    );
    expect(container.querySelectorAll("br")).toHaveLength(1);
    expect(container.querySelectorAll("p")).toHaveLength(2);
  });

  it("says so when a picture is gone", () => {
    render(<WrittenText text="![The new menu](https://cdn.test/a.png)" />);
    fireEvent.error(screen.getByRole("img", { name: "The new menu" }));
    expect(
      screen.getByText("The new menu (image unavailable)")
    ).toBeInTheDocument();
  });

  it("never renders HTML somebody typed", () => {
    const { container } = render(
      <WrittenText text={'Hello <img src="x" onerror="alert(1)">'} />
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent('<img src="x" onerror="alert(1)">');
  });

  it("shows a picture at the size and side it was given", () => {
    render(
      <WrittenText text="![Menu](https://cdn.test/a.png#align=left&width=250)" />
    );
    const picture = screen.getByRole("img", { name: "Menu" });
    expect(picture).toHaveAttribute("src", "https://cdn.test/a.png");
    expect(picture).toHaveClass("me-auto");
    expect(picture).toHaveStyle({ width: "250px" });
  });
});
