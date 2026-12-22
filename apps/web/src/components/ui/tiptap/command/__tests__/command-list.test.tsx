import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import type { RefObject } from "react";
import { createRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CommandListHandle } from "@/components/ui/tiptap/command/command-items";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal("ResizeObserver", ResizeObserverStub);
HTMLElement.prototype.scrollIntoView = vi.fn();

const createMockIcon = (name: string) => {
  const Icon = (props: Record<string, unknown>) => (
    <svg data-testid={`icon-${name}`} {...props} />
  );
  Icon.displayName = name;
  return Icon;
};

const createMockItems = () => [
  {
    command: vi.fn(),
    description: "Large section heading",
    icon: createMockIcon("heading-1"),
    title: "Heading 1",
  },
  {
    command: vi.fn(),
    description: "Create a bullet list",
    icon: createMockIcon("bullet-list"),
    title: "Bullet List",
  },
  {
    command: vi.fn(),
    description: "Display code",
    icon: createMockIcon("code-block"),
    title: "Code Block",
  },
];

const pressKey = (ref: RefObject<CommandListHandle | null>, key: string) =>
  ref.current?.onKeyDown({
    event: new KeyboardEvent("keydown", { cancelable: true, key }),
  });

describe("CommandList", () => {
  let CommandList: typeof import("@/components/ui/tiptap/command/command-list").CommandList;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import("@/components/ui/tiptap/command/command-list");
    CommandList = mod.CommandList;
  });

  it("returns null when items array is empty", () => {
    const { container } = render(<CommandList command={vi.fn()} items={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("highlights first item by default", () => {
    const items = createMockItems();
    render(<CommandList command={vi.fn()} items={items} />);

    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    expect(options[1]).toHaveAttribute("aria-selected", "false");
  });

  it("moves the selection to the option under the pointer", () => {
    const items = createMockItems();
    const command = vi.fn();
    const ref = createRef<CommandListHandle>();
    render(<CommandList command={command} items={items} ref={ref} />);

    const third = screen.getByRole("option", { name: /Code Block/ });
    fireEvent.pointerMove(third);

    expect(third).toHaveAttribute("aria-selected", "true");
    pressKey(ref, "Enter");
    expect(command).toHaveBeenCalledWith(items[2]);
  });

  it("calls command with correct item on click", () => {
    const items = createMockItems();
    const command = vi.fn();
    render(<CommandList command={command} items={items} />);

    fireEvent.click(screen.getByText("Bullet List"));
    expect(command).toHaveBeenCalledWith(items[1]);
  });

  it("prevents default on mouseDown", () => {
    const items = createMockItems();
    render(<CommandList command={vi.fn()} items={items} />);

    const option = screen.getByText("Bullet List");
    const event = createEvent.mouseDown(option);
    fireEvent(option, event);
    expect(event.defaultPrevented).toBe(true);
  });

  describe("keyboard navigation", () => {
    it("ArrowDown moves selection down", () => {
      const ref = createRef<CommandListHandle>();
      render(
        <CommandList command={vi.fn()} items={createMockItems()} ref={ref} />
      );

      let result: boolean | undefined = false;
      act(() => {
        result = pressKey(ref, "ArrowDown");
      });
      expect(result).toBe(true);
      expect(screen.getAllByRole("option")[1]).toHaveAttribute(
        "aria-selected",
        "true"
      );
    });

    it("ArrowUp moves selection up (wraps around)", () => {
      const ref = createRef<CommandListHandle>();
      render(
        <CommandList command={vi.fn()} items={createMockItems()} ref={ref} />
      );

      let result: boolean | undefined = false;
      act(() => {
        result = pressKey(ref, "ArrowUp");
      });
      expect(result).toBe(true);
      expect(screen.getAllByRole("option")[2]).toHaveAttribute(
        "aria-selected",
        "true"
      );
    });

    it("Enter selects the current item", () => {
      const items = createMockItems();
      const command = vi.fn();
      const ref = createRef<CommandListHandle>();
      render(<CommandList command={command} items={items} ref={ref} />);

      expect(pressKey(ref, "Enter")).toBe(true);
      expect(command).toHaveBeenCalledWith(items[0]);
    });

    it("lets Enter through when no command matches", () => {
      const ref = createRef<CommandListHandle>();
      render(<CommandList command={vi.fn()} items={[]} ref={ref} />);

      const event = new KeyboardEvent("keydown", {
        cancelable: true,
        key: "Enter",
      });
      expect(ref.current?.onKeyDown({ event })).toBe(false);
      expect(event.defaultPrevented).toBe(false);
    });

    it("unhandled key returns false", () => {
      const ref = createRef<CommandListHandle>();
      render(
        <CommandList command={vi.fn()} items={createMockItems()} ref={ref} />
      );

      expect(pressKey(ref, "Tab")).toBe(false);
    });
  });

  it("resets selected index when items change", () => {
    const items = createMockItems();
    const command = vi.fn();
    const ref = createRef<CommandListHandle>();
    const { rerender } = render(
      <CommandList command={command} items={items} ref={ref} />
    );

    act(() => {
      pressKey(ref, "ArrowDown");
    });

    const newItems = items.slice(0, 1);
    rerender(<CommandList command={command} items={newItems} ref={ref} />);

    pressKey(ref, "Enter");
    expect(command).toHaveBeenCalledWith(newItems[0]);
  });
});
