import { RefletError } from "../../../types";

export interface FailureCopy {
  failed: string;
  offline: string;
}

const isRefusal = (error: unknown): error is RefletError =>
  error instanceof RefletError && error.status >= 400 && error.status < 500;

/** What the API says about a refused report is for the reporter. An outage only gets a plain "try again". */
export function describeFailure(error: unknown, copy: FailureCopy): string {
  if (!navigator.onLine) {
    return copy.offline;
  }
  return isRefusal(error) ? error.message : copy.failed;
}
