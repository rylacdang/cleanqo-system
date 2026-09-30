/**
 * Cache-first loading policy shared by all zustand stores.
 *
 * Screens render cached data instantly on revisit. A background refresh only
 * fires when the cache is older than STALE_TIME_MS, and it never flips the
 * blocking `isLoading` flag — it uses `isRefreshing` instead so the UI
 * never flashes a spinner over content the user is already reading.
 */
export const STALE_TIME_MS = 60_000;

export interface RefreshOptions {
  /**
   * Ignore staleness and fetch from the server regardless of cache age.
   * Always pass `force: true` for explicit user actions: pull-to-refresh,
   * retry buttons, and post-mutation reloads.
   */
  force?: boolean;
}

/**
 * True when a fetched-at timestamp exists and is younger than STALE_TIME_MS.
 */
export function isFresh(fetchedAt: number | null | undefined, now: number = Date.now()): boolean {
  return typeof fetchedAt === 'number' && now - fetchedAt < STALE_TIME_MS;
}
