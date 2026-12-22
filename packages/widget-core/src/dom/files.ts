interface FileRules {
  /** "a picture", "a picture or a PDF". */
  kind: string;
  most: number;
  /** What to use instead, in words. */
  types: Readonly<Record<string, string>>;
}

const LARGEST_FILE = 10 * 1024 * 1024;

const refusalOf = (file: File, { kind, types }: FileRules): string | null => {
  if (!Object.hasOwn(types, file.type)) {
    const names = Object.values(types);
    return `${file.name} isn’t ${kind}. Use ${names.slice(0, -1).join(", ")} or ${names.at(-1)}.`;
  }
  return file.size > LARGEST_FILE ? `${file.name} is larger than 10 MB.` : null;
};

/** Adds the files that can be sent to the ones already there, and says why others can't. */
export const addFiles = (
  current: readonly File[],
  added: Iterable<File>,
  rules: FileRules
): { error: string | null; files: File[] } => {
  const files = [...current];
  let error: string | null = null;
  for (const file of added) {
    const refusal = refusalOf(file, rules);
    if (refusal) {
      error = refusal;
    } else if (files.length === rules.most) {
      error = `You can add up to ${rules.most} files.`;
    } else {
      files.push(file);
    }
  }
  return { error, files };
};
