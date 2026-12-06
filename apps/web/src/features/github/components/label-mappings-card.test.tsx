import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@phosphor-icons/react", () => ({
  Plus: ({ className }: { className?: string }) => (
    <span className={className} data-testid="icon-plus" />
  ),
  Tag: ({ className }: { className?: string }) => (
    <span className={className} data-testid="icon-tag" />
  ),
  Trash: ({ className }: { className?: string }) => (
    <span className={className} data-testid="icon-trash" />
  ),
}));

vi.mock("@ctrl-ui/react/ui/badge", () => ({
  Badge: ({
    children,
    style,
    variant,
  }: {
    children: React.ReactNode;
    style?: React.CSSProperties;
    variant?: string;
  }) => (
    <span data-variant={variant} style={style}>
      {children}
    </span>
  ),
}));

vi.mock("@ctrl-ui/react/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    size,
    variant,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    size?: string;
    variant?: string;
  }) => (
    <button
      data-size={size}
      data-variant={variant}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  ),
}));

vi.mock("@ctrl-ui/react/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
    open ? <div data-testid="dialog">{children}</div> : null,
  DialogBody: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogDescription: ({ children }: { children: React.ReactNode }) => (
    <p>{children}</p>
  ),
  DialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
}));

vi.mock("@ctrl-ui/react/ui/select", () => ({
  Select: ({
    children,
    onValueChange,
    value,
  }: {
    children: React.ReactNode;
    onValueChange?: (value: string) => void;
    value?: string;
  }) => <div data-testid="select">{children}</div>,
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectItem: ({
    children,
    value,
  }: {
    children: React.ReactNode;
    value: string;
  }) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectValue: ({ placeholder }: { placeholder?: string }) => (
    <span>{placeholder}</span>
  ),
}));

vi.mock("@ctrl-ui/react/ui/switch", () => ({
  Switch: ({
    checked,
    onCheckedChange,
    id,
  }: {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    id?: string;
  }) => (
    <button
      aria-checked={checked}
      data-testid={`switch-${id}`}
      onClick={() => onCheckedChange(!checked)}
      role="switch"
      type="button"
    />
  ),
}));

vi.mock("@/features/github/components/swatch-select-field", () => ({
  SwatchSelectField: ({
    emptyOptionLabel,
    id,
    label,
    onValueChange,
    options,
    value,
  }: {
    emptyOptionLabel?: string;
    id: string;
    label: string;
    onValueChange: (value: string) => void;
    options: { key: string; label: string; value: string }[];
    value: string;
  }) => (
    <>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        onChange={(event) => onValueChange(event.target.value)}
        value={value}
      >
        <option value="">{emptyOptionLabel ?? "Select"}</option>
        {options.map((option) => (
          <option key={option.key} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  ),
}));

import { LabelMappingsSection } from "./label-mappings-card";

const defaultProps = {
  githubLabels: [],
  isAdmin: true,
  isLoadingLabels: false,
  mappings: [],
  onAddMapping: vi.fn(),
  onDeleteMapping: vi.fn(),
  onFetchLabels: vi.fn(),
  statuses: [],
  tags: [],
};

const githubLabels = [
  { color: "d73a4a", description: null, id: "label-1", name: "bug" },
];

const statuses = [
  {
    _id: "status-triage" as never,
    color: "gray",
    name: "Triage",
    order: 0,
    semanticStatus: "under_review" as const,
  },
  {
    _id: "status-later" as never,
    color: "blue",
    name: "Later",
    order: 3,
    semanticStatus: "planned" as const,
  },
  {
    _id: "status-next" as never,
    color: "blue",
    name: "Next up",
    order: 2,
    semanticStatus: "planned" as const,
  },
];

describe("LabelMappingsSection", () => {
  it("shows empty state when no mappings", () => {
    render(<LabelMappingsSection {...defaultProps} />);
    expect(screen.getByText("No label mappings yet")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Map a GitHub label to a Reflet tag to sync issues by label."
      )
    ).toBeInTheDocument();
  });

  it("hides Add mapping button for non-admin", () => {
    render(<LabelMappingsSection {...defaultProps} isAdmin={false} />);
    expect(screen.queryByText("Add mapping")).toBeNull();
  });

  it("renders mappings when provided", () => {
    const mappings = [
      {
        _id: "map1" as never,
        autoSync: true,
        githubLabelColor: "ff0000",
        githubLabelName: "bug",
        tagColor: "00ff00",
        tagName: "Bug",
      },
    ];
    render(<LabelMappingsSection {...defaultProps} mappings={mappings} />);
    expect(screen.getByText("bug")).toBeInTheDocument();
    expect(screen.getByText("Bug")).toBeInTheDocument();
    expect(screen.getByText("Auto-sync")).toBeInTheDocument();
  });

  it("renders arrow between label and tag", () => {
    const mappings = [
      {
        _id: "map1" as never,
        autoSync: false,
        githubLabelName: "feature",
        tagName: "Feature",
      },
    ];
    render(<LabelMappingsSection {...defaultProps} mappings={mappings} />);
    expect(screen.getByText("→")).toBeInTheDocument();
  });

  it("does not show arrow when no tagName", () => {
    const mappings = [
      {
        _id: "map1" as never,
        autoSync: false,
        githubLabelName: "feature",
      },
    ];
    render(<LabelMappingsSection {...defaultProps} mappings={mappings} />);
    expect(screen.queryByText("→")).toBeNull();
  });

  it("hides delete button for non-admin on mappings", () => {
    const mappings = [
      {
        _id: "map1" as never,
        autoSync: true,
        githubLabelName: "bug",
      },
    ];
    render(
      <LabelMappingsSection
        {...defaultProps}
        isAdmin={false}
        mappings={mappings}
      />
    );
    expect(screen.queryByTestId("icon-trash")).toBeNull();
  });

  it("calls onDeleteMapping when delete is clicked", async () => {
    const onDeleteMapping = vi.fn();
    const user = userEvent.setup();
    const mappings = [
      {
        _id: "map1" as never,
        autoSync: false,
        githubLabelName: "bug",
      },
    ];
    render(
      <LabelMappingsSection
        {...defaultProps}
        mappings={mappings}
        onDeleteMapping={onDeleteMapping}
      />
    );
    const trashIcon = screen.getByTestId("icon-trash");
    await user.click(trashIcon.closest("button")!);
    expect(onDeleteMapping).toHaveBeenCalledWith("map1");
  });

  it("opens dialog when Add mapping clicked", async () => {
    const user = userEvent.setup();
    render(<LabelMappingsSection {...defaultProps} />);
    await user.click(screen.getByText("Add mapping"));
    expect(screen.getByTestId("dialog")).toBeInTheDocument();
    expect(screen.getByText("Add label mapping")).toBeInTheDocument();
  });

  it("calls onFetchLabels when dialog opens with no labels", async () => {
    const onFetchLabels = vi.fn();
    const user = userEvent.setup();
    render(
      <LabelMappingsSection {...defaultProps} onFetchLabels={onFetchLabels} />
    );
    await user.click(screen.getByText("Add mapping"));
    expect(onFetchLabels).toHaveBeenCalled();
  });

  it("offers the first column of each status, after Keep default", async () => {
    const user = userEvent.setup();
    render(<LabelMappingsSection {...defaultProps} statuses={statuses} />);
    await user.click(screen.getByText("Add mapping"));
    const options = within(
      screen.getByLabelText("Status for imported issues")
    ).getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Keep default",
      "Triage",
      "Next up",
    ]);
  });

  it("adds the mapping with the chosen import status", async () => {
    const onAddMapping = vi.fn();
    const user = userEvent.setup();
    render(
      <LabelMappingsSection
        {...defaultProps}
        githubLabels={githubLabels}
        onAddMapping={onAddMapping}
        statuses={statuses}
      />
    );
    await user.click(screen.getByText("Add mapping"));
    await user.selectOptions(screen.getByLabelText("GitHub label"), "bug");
    await user.selectOptions(
      screen.getByLabelText("Status for imported issues"),
      "planned"
    );
    await user.click(screen.getAllByText("Add mapping").at(-1)!);
    expect(onAddMapping).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultStatus: "planned",
        githubLabelName: "bug",
      })
    );
  });

  it("Keep default leaves the status to the organization's default", async () => {
    const onAddMapping = vi.fn();
    const user = userEvent.setup();
    render(
      <LabelMappingsSection
        {...defaultProps}
        githubLabels={githubLabels}
        onAddMapping={onAddMapping}
        statuses={statuses}
      />
    );
    await user.click(screen.getByText("Add mapping"));
    await user.selectOptions(screen.getByLabelText("GitHub label"), "bug");
    await user.click(screen.getAllByText("Add mapping").at(-1)!);
    expect(onAddMapping).toHaveBeenCalledWith(
      expect.objectContaining({ defaultStatus: undefined })
    );
  });

  it("shows which status a mapping imports issues as", () => {
    const mappings = [
      {
        _id: "map1" as never,
        autoSync: true,
        defaultStatus: "planned" as const,
        githubLabelName: "bug",
      },
    ];
    render(
      <LabelMappingsSection
        {...defaultProps}
        mappings={mappings}
        statuses={statuses}
      />
    );
    expect(screen.getByText("Imports as Next up")).toBeInTheDocument();
  });
});
