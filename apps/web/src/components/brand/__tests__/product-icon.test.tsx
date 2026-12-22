import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductIcon } from "@/components/brand/product-icon";

function renderIcon(icon: React.ReactElement) {
  const { container } = render(icon);
  return container.querySelector("svg");
}

describe("ProductIcon", () => {
  it("is hidden from assistive technology and follows the text colour", () => {
    const icon = renderIcon(<ProductIcon name="inbox" />);

    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon?.querySelector("[stroke]")).toHaveAttribute(
      "stroke",
      "currentColor"
    );
  });

  it("tints the inside only on the current page", () => {
    const idle = renderIcon(<ProductIcon name="roadmap" />);
    const active = renderIcon(<ProductIcon active name="roadmap" />);

    expect(idle?.querySelector("[data-part=active-fill]")).toBeNull();
    expect(
      active?.querySelector("[data-part=active-fill]")
    ).toBeInTheDocument();
  });

  it("keeps the marks without an active drawing unchanged", () => {
    const icon = renderIcon(<ProductIcon active name="send" />);

    expect(icon?.querySelector("[data-part=active-fill]")).toBeNull();
  });
});
