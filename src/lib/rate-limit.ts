// Einfache Begrenzung von Versuchen pro IP (im Arbeitsspeicher).
// Gilt pro Server-Instanz – reicht als Schutz gegen grobe Spam-Versuche.

type Entry = { count: number; resetAt: number };

// Über globalThis, damit der Zähler Hot Reloads in der Entwicklung übersteht.
const globalStore = globalThis as unknown as { rateLimits?: Map<string, Entry> };
const store = (globalStore.rateLimits ??= new Map<string, Entry>());

/** Zählt einen Versuch. Gibt false zurück, wenn das Limit überschritten ist. */
export function hit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export function isLimited(key: string, limit: number): boolean {
  const entry = store.get(key);
  return Boolean(entry && entry.resetAt > Date.now() && entry.count >= limit);
}

export function reset(key: string): void {
  store.delete(key);
}
