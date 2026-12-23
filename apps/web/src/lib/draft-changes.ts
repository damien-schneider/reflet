const isSameValue = (first: unknown, second: unknown): boolean =>
  Object.is(first, second) || JSON.stringify(first) === JSON.stringify(second);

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

const withoutUntouched = <Values extends object>(
  { from, to }: Edits<Values>,
  live: Values
): Edits<Values> => {
  const opened = { ...live, ...from };
  const touched = changesFrom(opened, to);
  return { from: sameFields(opened, touched), to: touched };
};

/** The edits after one more. A field that is typed back follows the record again. */
export const editsAfter = <Values extends object>(
  { from, to }: Edits<Values>,
  change: Partial<Values>,
  live: Values
): Edits<Values> => withoutUntouched({ from, to: { ...to, ...change } }, live);

/** The edits after `sent` was saved: only what was typed since is still one. */
export const editsSince = <Values extends object>(
  { from, to }: Edits<Values>,
  sent: Partial<Values>,
  live: Values
): Edits<Values> => withoutUntouched({ from: { ...from, ...sent }, to }, live);

/** The record as it is, with the edits on top. */
export const readEdits = <Values extends object>(
  { from, to }: Edits<Values>,
  live: Values
) => ({
  /** Compare with this to know what somebody changed. */
  opened: { ...live, ...from },
  values: { ...live, ...to },
});
