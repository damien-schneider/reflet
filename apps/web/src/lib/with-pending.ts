/**
 * Marks a control busy while `task` runs and always clears it, so a failure
 * never leaves a button stuck disabled. It lives outside components because
 * React Compiler cannot compile a `finally` clause.
 */
export const withPending = async <T>(
  setPending: (pending: boolean) => void,
  task: () => Promise<T>
): Promise<T> => {
  setPending(true);
  try {
    return await task();
  } finally {
    setPending(false);
  }
};
