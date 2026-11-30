/**
 * Tiny in-memory TTL cache for expensive admin-only reads (full orders+items,
 * full products) that multiple admin pages independently re-fetch when the
 * admin navigates between them (Dashboard, Orders, Customers all read the
 * whole orders table; Dashboard and Products both read the whole products
 * table). Same pattern as lib/hooks/useStoreSettings.ts's module-level cache.
 *
 * Scope and safety:
 *  - Lives only in this browser tab's memory, under that admin's own already
 *    RLS-authorized Supabase client -- never shared across users/sessions,
 *    never persisted, never bypasses a permission check.
 *  - Short TTL (see DEFAULT_TTL_MS) as a backstop, PLUS every admin write
 *    path (order status/payment updates, product create/update/delete)
 *    calls invalidate() for the relevant key right after a successful
 *    write, so the admin never sees stale data as a result of their own
 *    action -- only other admins' concurrent changes can lag, for at most
 *    one TTL window, same as the existing NotificationsBell 60s poll.
 */

const DEFAULT_TTL_MS = 45_000;

interface Entry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

/** Returns the cached value for `key` if still fresh, fetching (and de-duping concurrent calls) otherwise. */
export async function cached<T>(key: string, fetcher: () => Promise<T>, ttlMs: number = DEFAULT_TTL_MS): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const promise = fetcher()
    .then((value) => {
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      inflight.delete(key);
      return value;
    })
    .catch((err) => {
      inflight.delete(key);
      throw err;
    });

  inflight.set(key, promise);
  return promise;
}

/** Call after any write that changes what `key` holds, so the next read is forced fresh. */
export function invalidateAdminCache(key: string) {
  store.delete(key);
}
