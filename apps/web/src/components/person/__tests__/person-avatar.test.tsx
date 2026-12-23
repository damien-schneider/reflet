import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AvatarStack } from "@/components/person/avatar-stack";
import { PersonAvatar } from "@/components/person/person-avatar";

const SOFIA = { id: "1", name: "Sofia Klein" };

describe("PersonAvatar", () => {
  it("shows initials, one letter when it is tiny", () => {
    const { rerender } = render(<PersonAvatar person={SOFIA} size={28} />);
    expect(screen.getByText("SK")).toBeInTheDocument();
    rerender(<PersonAvatar person={SOFIA} size={18} />);
    expect(screen.getByText("S")).toBeInTheDocument();
  });

  it("never invents a letter for somebody without a name", () => {
    const { container } = render(<PersonAvatar isLabelled person={{}} />);
    expect(container.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("Visitor")).toHaveClass("sr-only");
  });

  it("is silent next to a written name and speaks when alone", () => {
    const { container, rerender } = render(<PersonAvatar person={SOFIA} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    rerender(<PersonAvatar isLabelled person={SOFIA} />);
    expect(container.firstElementChild).not.toHaveAttribute("aria-hidden");
    expect(screen.getByText("Sofia Klein")).toBeInTheDocument();
  });

  it("names the status dot", () => {
    render(<PersonAvatar person={SOFIA} status="online" />);
    expect(screen.getByText("Online")).toBeInTheDocument();
  });
});

describe("AvatarStack", () => {
  const people = ["Sofia Klein", "Lina Haddad", "Maya Chen", "Ada Okafor"].map(
    (name, index) => ({ id: String(index), name })
  );

  it("reads the names and how many more there are", () => {
    render(<AvatarStack max={2} people={people} total={12} />);
    expect(
      screen.getByLabelText("Sofia Klein, Lina Haddad, and 10 more")
    ).toBeInTheDocument();
    expect(screen.getByText("+10")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows nothing for nobody", () => {
    const { container } = render(<AvatarStack people={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
