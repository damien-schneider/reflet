const STORAGE_KEY = "reflet_visitor_id";
const ID_BYTES = 16;

/** The id is all that opens a conversation, so it has to be impossible to guess. */
const createId = (): string =>
  `v_${Array.from(crypto.getRandomValues(new Uint8Array(ID_BYTES)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")}`;

/** The same visitor on every visit, or for this page only when storage is off. */
export const readVisitorId = (): string => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return stored;
    }
    const created = createId();
    localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    return createId();
  }
};
