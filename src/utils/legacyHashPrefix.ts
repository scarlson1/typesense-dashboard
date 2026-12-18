/**
 * Builds before v1.1.12 gave the router a `basepath` equal to the Vite base.
 * With hash history that prefix ended up inside the hash, so GitHub Pages URLs
 * looked like `/typesense-dashboard/#/typesense-dashboard/collections`. Hash
 * routing never reads the URL path, so the basepath is gone; this maps those
 * old links (bookmarks, shared links) onto the routes they pointed at.
 *
 * Returns the hash with the legacy prefix removed, or null when there is
 * nothing to strip (no prefix, root-domain hosts, Electron's relative base).
 */
export const stripLegacyHashPrefix = (
  hash: string,
  viteBase: string,
): string | null => {
  // Only absolute, non-root bases ever produced a prefix ('/' and Electron's
  // './' did not).
  if (!viteBase.startsWith('/')) return null;
  const prefix = viteBase.replace(/\/+$/, '');
  if (!prefix) return null;

  const legacy = `#${prefix}`;
  if (!hash.startsWith(legacy)) return null;

  // Match whole segments only: `#/typesense-dashboard-x` is not the prefix.
  const rest = hash.slice(legacy.length);
  if (rest !== '' && !rest.startsWith('/') && !rest.startsWith('?')) return null;

  if (rest === '' || rest.startsWith('?')) return `#/${rest}`;
  return `#${rest}`;
};

/**
 * Rewrite a legacy-prefixed hash in place, now and on every later hash
 * change. Opening an old link in a tab that already has the app loaded is a
 * same-document navigation (popstate + hashchange, no reload), so a one-off
 * check at startup is not enough.
 *
 * Call this before creating the router's hash history: listeners run in
 * registration order, so the URL is rewritten before the router reads it.
 */
export const installLegacyHashRedirect = (viteBase: string) => {
  const redirect = () => {
    const stripped = stripLegacyHashPrefix(window.location.hash, viteBase);
    if (stripped === null) return;
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}${stripped}`,
    );
  };

  redirect();
  window.addEventListener('popstate', redirect);
  window.addEventListener('hashchange', redirect);
};
