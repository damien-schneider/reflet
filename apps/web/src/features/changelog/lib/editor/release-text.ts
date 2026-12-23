import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { UNTITLED_RELEASE_TITLE } from "@reflet/backend/convex/changelog/release_text";

/** What is typed into the page itself. The version is chosen, not typed along. */
const TEXT_FIELDS = ["description", "title"] as const;

type TextField = (typeof TEXT_FIELDS)[number];

export type ReleaseText = Record<TextField, string>;

interface FieldEdit {
  isSaved: boolean;
  value: string;
}

export type FieldEdits = Partial<Record<TextField, FieldEdit>>;

/** The text as the server has it, without the stand-in for a missing title. */
export const storedText = (
  release: Pick<Doc<"releases">, "description" | "title"> | undefined
): ReleaseText => ({
  description: release?.description ?? "",
  title:
    release === undefined || release.title === UNTITLED_RELEASE_TITLE
      ? ""
      : release.title,
});

/** An edit wins until the server has it. From then on the server does. */
export function shownText(
  edits: FieldEdits,
  stored: ReleaseText,
  isCreated: boolean
): ReleaseText {
  const shown = { ...stored };
  for (const field of TEXT_FIELDS) {
    const edit = edits[field];
    if (edit && !(edit.isSaved && isCreated)) {
      shown[field] = edit.value;
    }
  }
  return shown;
}

export function unsavedEdits(edits: FieldEdits): FieldEdits {
  const unsaved: FieldEdits = {};
  for (const field of TEXT_FIELDS) {
    const edit = edits[field];
    if (edit && !edit.isSaved) {
      unsaved[field] = edit;
    }
  }
  return unsaved;
}

export const hasEdits = (edits: FieldEdits): boolean =>
  TEXT_FIELDS.some((field) => edits[field] !== undefined);

/** Leaves out what already went along with the first save. */
export function editsAfter(unsaved: FieldEdits, sent: ReleaseText): FieldEdits {
  const later: FieldEdits = {};
  for (const field of TEXT_FIELDS) {
    const edit = unsaved[field];
    if (edit && edit.value !== sent[field]) {
      later[field] = edit;
    }
  }
  return later;
}

/** Whatever was typed while the save was on its way stays unsaved. */
export function markSaved(edits: FieldEdits, written: FieldEdits): FieldEdits {
  const next = { ...edits };
  for (const field of TEXT_FIELDS) {
    const edit = written[field];
    if (edit && next[field]?.value === edit.value) {
      next[field] = { isSaved: true, value: edit.value };
    }
  }
  return next;
}

export const isBlank = ({ description, title }: ReleaseText): boolean =>
  !(title.trim() || description.trim());

/** The arguments of a save. A field that did not change stays undefined. */
export const toStored = (edits: FieldEdits): Partial<ReleaseText> => ({
  description:
    edits.description &&
    (edits.description.value.trim() ? edits.description.value : ""),
  title:
    edits.title &&
    (edits.title.value.trim() ? edits.title.value : UNTITLED_RELEASE_TITLE),
});

/** "Draft 4.2", "Scheduled 4.2", "Release 4.1", "New release" */
export const releaseCrumb = (
  release:
    | Pick<Doc<"releases">, "publishedAt" | "scheduledPublishAt" | "version">
    | undefined
): string => {
  if (!release) {
    return "New release";
  }
  const unpublished =
    release.scheduledPublishAt === undefined ? "Draft" : "Scheduled";
  const kind = release.publishedAt === undefined ? unpublished : "Release";
  return release.version ? `${kind} ${release.version}` : kind;
};
