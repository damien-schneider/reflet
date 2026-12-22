import type { BoardRequest } from "@/features/roadmap/lib/board";
import type { CardVisibility } from "@/features/roadmap/lib/card-visibility";
import { cardVisibility } from "@/features/roadmap/lib/card-visibility";
import { personName } from "@/lib/person";

export const ALL = "all";
export const NOBODY = "nobody";

export const AUDIENCES = ["all", "public", "team_only", "waiting"] as const;

/** Who can see a card: everyone, or only one of the three groups. */
export type Audience = (typeof AUDIENCES)[number];

export const AUDIENCE_LABELS: Record<Audience, string> = {
  all: "Everyone",
  public: "Public only",
  team_only: "Team only",
  waiting: "Waiting for approval",
};

export interface BoardFilters {
  audience: Audience;
  /** A milestone id, or `ALL`. */
  milestone: string;
  /** A user id, `NOBODY` or `ALL`. */
  owner: string;
  search: string;
}

export const NO_FILTERS: BoardFilters = {
  audience: "all",
  milestone: ALL,
  owner: ALL,
  search: "",
};

export const isAudience = (value: string | null): value is Audience =>
  AUDIENCES.some((audience) => audience === value);

export const isFiltered = (filters: BoardFilters): boolean =>
  filters.search.trim() !== "" ||
  filters.audience !== "all" ||
  filters.milestone !== ALL ||
  filters.owner !== ALL;

const AUDIENCE_OF = {
  public: "public",
  team_only: "team_only",
  waiting_approval: "waiting",
} as const satisfies Record<CardVisibility, Audience>;

const matchesSearch = (request: BoardRequest, search: string): boolean => {
  const needle = search.trim().toLowerCase();
  return (
    !needle ||
    request.title.toLowerCase().includes(needle) ||
    request.excerpt.toLowerCase().includes(needle)
  );
};

const matchesOwner = (request: BoardRequest, owner: string): boolean => {
  if (owner === ALL) {
    return true;
  }
  return owner === NOBODY
    ? request.assignee === null
    : request.assignee?.id === owner;
};

export function matchesFilters(
  request: BoardRequest,
  { audience, milestone, owner, search }: BoardFilters
): boolean {
  return (
    (audience === "all" || AUDIENCE_OF[cardVisibility(request)] === audience) &&
    (milestone === ALL ||
      request.milestones.some(({ _id }) => _id === milestone)) &&
    matchesOwner(request, owner) &&
    matchesSearch(request, search)
  );
}

export interface OwnerOption {
  label: string;
  value: string;
}

/** Everybody who owns a card on the board, by name. */
export function ownerOptions(requests: readonly BoardRequest[]): OwnerOption[] {
  const owners = new Map<string, string>();
  for (const { assignee } of requests) {
    if (assignee) {
      owners.set(assignee.id, personName(assignee));
    }
  }
  return [
    { label: "All owners", value: ALL },
    ...[...owners]
      .map(([value, label]) => ({ label, value }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    { label: "No owner", value: NOBODY },
  ];
}
