import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PersonCard } from "@/components/person/person-card";
import { PersonHover } from "@/components/person/person-hover";
import { TrustChip } from "@/components/person/trust-chip";

const SOFIA = { email: "sofia@northwind.com", name: "Sofia Klein" };

describe("PersonCard", () => {
  it("shows what the app said and where each count leads", async () => {
    const onMessage = vi.fn();
    render(
      <PersonCard
        counts={[
          { href: "/acme/feedback?person=1", label: "6 requests" },
          { label: "2 conversations" },
        ]}
        facts={[{ label: "plan", value: "Pro, yearly" }]}
        onMessage={onMessage}
        person={SOFIA}
        primaryAction={{ href: "/acme/people/1", label: "Open profile" }}
        reach="Replies are emailed to her."
        trust="verified"
      />
    );
    expect(
      screen.getByRole("article", { name: "Sofia Klein" })
    ).toHaveTextContent("sofia@northwind.com");
    expect(screen.getByRole("term")).toHaveTextContent("plan");
    expect(screen.getByRole("definition")).toHaveTextContent("Pro, yearly");
    expect(screen.getByRole("link", { name: "6 requests" })).toHaveAttribute(
      "href",
      "/acme/feedback?person=1"
    );
    expect(screen.queryByRole("link", { name: "2 conversations" })).toBeNull();
    expect(screen.getByText("Replies are emailed to her.")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Write to Sofia" })
    );
    expect(onMessage).toHaveBeenCalledOnce();
  });

  it("says visitor once and never guesses a name", () => {
    render(<PersonCard person={{}} trust="visitor" />);
    expect(screen.getAllByText("Visitor")).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Not signed in" })
    ).toBeInTheDocument();
    expect(screen.getByText("No email")).toBeInTheDocument();
  });

  it("does not repeat an email that already stands in for the name", () => {
    render(
      <PersonCard person={{ email: "lina@brightdesk.io" }} trust="unverified" />
    );
    expect(screen.getAllByText("lina@brightdesk.io")).toHaveLength(1);
  });
});

describe("TrustChip", () => {
  it("explains itself on demand", async () => {
    render(<TrustChip trust="unverified" />);
    await userEvent.click(
      screen.getByRole("button", { name: "Name not verified" })
    );
    expect(
      await screen.findByText(/without signing it, so anyone could have typed/)
    ).toBeInTheDocument();
  });
});

describe("PersonHover", () => {
  it("mounts the card only while it is open", async () => {
    const load = vi.fn();
    function Card() {
      load();
      return <p>Loaded card</p>;
    }
    render(
      <PersonHover card={<Card />} name="Sofia Klein">
        Sofia Klein
      </PersonHover>
    );
    expect(load).not.toHaveBeenCalled();
    const trigger = screen.getByRole("button", { name: "About Sofia Klein" });
    await userEvent.tab();
    expect(trigger).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("Loaded card")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByText("Loaded card")).not.toBeInTheDocument()
    );
  });

  it("adds no second tab stop beside the name", () => {
    render(
      <PersonHover card="Card" isRedundant name="Sofia Klein">
        SK
      </PersonHover>
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("button", { hidden: true })).toHaveAttribute(
      "tabindex",
      "-1"
    );
  });
});
