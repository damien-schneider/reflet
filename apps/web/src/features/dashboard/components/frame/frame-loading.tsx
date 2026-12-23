/**
 * While we find out who is here the page stays empty. Every page has a skeleton
 * of its own, and a list drawn before a form or a board only makes it jump.
 */
export function PageLoading() {
  return (
    <p aria-busy="true" className="sr-only" role="status">
      Loading
    </p>
  );
}
