import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setViewportWidth } from "@/components/page/__tests__/viewport.fixtures";
import { DetailPage } from "@/components/page/detail-page";

function renderDetail(asideBelow?: "block" | "sheet") {
  return render(
    <DetailPage
      aside={<p>Maya Chen owns it</p>}
      asideBelow={asideBelow}
      asideLabel="Our answer"
      bar={<p>Bar</p>}
      footer={<p>Composer</p>}
    >
      <h1>Dark mode for the dashboard</h1>
    </DetailPage>
  );
}

describe("DetailPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the second pane beside the content on a wide screen", () => {
    setViewportWidth(1440);
    renderDetail();

    expect(
      screen.getByRole("complementary", { name: "Our answer" })
    ).toHaveTextContent("Maya Chen owns it");
    expect(screen.getByText("Composer")).toBeInTheDocument();
  });

  it("opens the second pane as a sheet when there is no room", async () => {
    setViewportWidth(390);
    const user = userEvent.setup();
    renderDetail();

    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.queryByText("Maya Chen owns it")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Our answer" }));

    const sheet = await screen.findByRole("dialog", { name: "Our answer" });
    expect(sheet).toHaveTextContent("Maya Chen owns it");
  });

  it("can put the second pane under the content instead", () => {
    setViewportWidth(390);
    renderDetail("block");

    expect(
      screen.getByRole("complementary", { name: "Our answer" })
    ).toHaveTextContent("Maya Chen owns it");
    expect(screen.queryByRole("button", { name: "Our answer" })).toBeNull();
  });

  it("offers no pane when there is none", () => {
    setViewportWidth(390);
    render(<DetailPage bar={<p>Bar</p>}>Content</DetailPage>);

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("complementary")).toBeNull();
  });
});
