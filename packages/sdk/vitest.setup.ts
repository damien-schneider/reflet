const openFetch = globalThis.fetch;

/** A test talks to the servers it starts itself. It never reaches the internet by accident. */
globalThis.fetch = (input, init) => {
  const url = new URL(
    input instanceof Request ? input.url : String(input),
    "http://localhost"
  );
  return ["127.0.0.1", "[::1]", "localhost"].includes(url.hostname)
    ? openFetch(input, init)
    : Promise.reject(new TypeError(`No network in tests: ${url.origin}`));
};
