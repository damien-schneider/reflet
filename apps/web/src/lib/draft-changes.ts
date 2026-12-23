/** Texts that are picked, not ordered: every pick is an edit of its own. */
const isPicks = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const isSamePicks = (first: readonly string[], second: readonly string[]) => {
  const others = new Set(second);
  return (
    first.length === second.length && first.every((pick) => others.has(pick))
  );
};

const isSameValue = (first: unknown, second: unknown): boolean =>
  isPicks(first) && isPicks(second)
    ? isSamePicks(first, second)
    : Object.is(first, second) ||
      JSON.stringify(first) === JSON.stringify(second);

const isKeyOf = <Values extends object>(
  values: Values,
  key: PropertyKey
): key is keyof Values => key in values;

/** The edits that differ from what is saved: typing a value back is no change. */
export function changesFrom<Values extends object>(
  saved: Values,
  edits: Partial<Values>
): Partial<Values> {
  const changes: Partial<Values> = {};
  for (const key of Object.keys(edits)) {
    if (
      isKeyOf(saved, key) &&
      edits[key] !== undefined &&
      !isSameValue(saved[key], edits[key])
    ) {
      changes[key] = edits[key];
    }
  }
  return changes;
}

export const hasChanges = (changes: object): boolean =>
  Object.keys(changes).length > 0;

/** What `values` say in the fields that `changes` has. */
export function sameFields<Values extends object>(
  values: Values,
  changes: Partial<Values>
): Partial<Values> {
  const fields: Partial<Values> = {};
  for (const key of Object.keys(changes)) {
    if (isKeyOf(values, key)) {
      fields[key] = values[key];
    }
  }
  return fields;
}

/** A field somebody can empty says so with null: undefined means untouched. */
export type Fields<Values extends object> = {
  [Key in keyof Values]-?: NonNullable<unknown> | null;
};

/**
 * What somebody changed in a form over a record that others change too. It
 * holds only the fields they touched, so all the others follow the record.
 */
export interface Edits<Values extends object> {
  /** What those fields said when they began on them. */
  from: Partial<Values>;
  to: Partial<Values>;
}

export const NO_EDITS = { from: {}, to: {} } as const;

/** Records in a record, such as the live chats of a workspace. */
const isGroup = <Value>(value: Value): value is object & Value =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Picks come from fields of the same kind, so what is left of them is too. */
const isLike = <Value>(picks: unknown, _like: Value): picks is Value =>
  isPicks(picks);

const mergedPicks = (
  before: readonly string[],
  after: readonly string[],
  now: readonly string[]
): string[] => {
  const [old, picked, current] = [
    new Set(before),
    new Set(after),
    new Set(now),
  ];
  return [
    ...now.filter((pick) => picked.has(pick) || !old.has(pick)),
    ...after.filter((pick) => !(old.has(pick) || current.has(pick))),
  ];
};

interface Reading<Value> {
  /** Compare with this to know what somebody changed. */
  opened: Value;
  values: Value;
}

/** One field that was touched, over what the record says now. */
function readField<Value>(before: Value, after: Value, now: Value) {
  if (isPicks(before) && isPicks(after) && isPicks(now)) {
    const picks: unknown = mergedPicks(before, after, now);
    return { opened: now, values: isLike(picks, now) ? picks : after };
  }
  return isGroup(before) && isGroup(after) && isGroup(now)
    ? readEdits({ from: before, to: after }, now)
    : { opened: before, values: after };
}

/** The record as it is, with the edits on top. */
export function readEdits<Values extends object>(
  { from, to }: Edits<Values>,
  live: Values
): Reading<Values> {
  const reading = { opened: { ...live }, values: { ...live } };
  for (const key of Object.keys(live)) {
    if (!isKeyOf(live, key)) {
      continue;
    }
    const before = from[key];
    const after = to[key];
    if (
      before !== undefined &&
      after !== undefined &&
      !isSameValue(before, after)
    ) {
      const field = readField(before, after, live[key]);
      reading.opened[key] = field.opened;
      reading.values[key] = field.values;
    }
  }
  return reading;
}

const editsBetween = <Values extends object>(
  opened: Values,
  values: Values
): Edits<Values> => {
  const touched = changesFrom(opened, values);
  return { from: sameFields(opened, touched), to: touched };
};

/** The edits after one more. A field that is typed back follows the record again. */
export const editsAfter = <Values extends object>(
  edits: Edits<Values>,
  change: Partial<Values>,
  live: Values
): Edits<Values> => {
  const { opened, values } = readEdits(edits, live);
  return editsBetween(opened, { ...values, ...change });
};

/** The edits after `sent` was saved: only what was typed since is still one. */
export const editsSince = <Values extends object>(
  edits: Edits<Values>,
  sent: Partial<Values>,
  live: Values
): Edits<Values> => {
  const { opened, values } = readEdits(edits, live);
  return editsBetween({ ...opened, ...sent }, values);
};
