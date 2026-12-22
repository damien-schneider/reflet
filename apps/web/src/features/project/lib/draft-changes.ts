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
