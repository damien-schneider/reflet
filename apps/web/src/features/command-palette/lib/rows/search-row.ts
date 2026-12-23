import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { ComponentType } from "react";
import type { ProductIconName } from "@/components/brand/product-icon-shapes";
import type { Person } from "@/lib/person";

export type RowMark =
  | { icon: ComponentType<{ className?: string }>; kind: "glyph" }
  | { kind: "person"; person: Person }
  | { kind: "product"; name: ProductIconName };

export type RowTarget =
  | { href: string; isNewTab?: boolean; kind: "link" }
  | { kind: "action"; run: () => void }
  /** Stays in the dialog and shows what belongs to this person. */
  | { id: Id<"externalUsers">; kind: "person"; person: Person }
  /** Stays in the dialog and changes what is typed. */
  | { kind: "query"; query: string };

export interface SearchRow {
  /** No spaces: it is the value the list keeps the highlight by. */
  id: string;
  /** The keys that get there without the dialog. */
  keys?: readonly string[];
  mark: RowMark;
  /** At the end of the row: a stage, a version. */
  meta?: string;
  /** Shown as an age at the end of the row. */
  metaAt?: number;
  /** What it says inside, under the title. */
  snippet?: string;
  target: RowTarget;
  title: string;
  /** What Enter does, in words: "Open request". */
  verb: string;
}

export interface SearchGroup {
  /** "5+" when there are more than we show. */
  count?: string;
  id: string;
  label: string;
  rows: SearchRow[];
}

export interface FoundGroups {
  groups: SearchGroup[];
  /** The server could not say what else there is. */
  hasFailed: boolean;
  isSearching: boolean;
}

/** Groups that found nothing do not get a heading. */
export const withRows = (groups: readonly SearchGroup[]): SearchGroup[] =>
  groups.filter(({ rows }) => rows.length > 0);

export const allRows = (groups: readonly SearchGroup[]): SearchRow[] =>
  groups.flatMap(({ rows }) => rows);
