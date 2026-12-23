interface Submission {
  preventDefault: () => void;
}

/** A form we send ourselves: the browser must not load the page again. */
export const submitWith =
  (send: () => unknown) =>
  (event: Submission): void => {
    event.preventDefault();
    send();
  };
