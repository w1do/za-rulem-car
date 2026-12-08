interface CacheRecord {
  readonly expiresAt: number;
  readonly value: unknown;
}

export interface TtlCacheOptions {
  readonly ttlMs: number;
  readonly now?: () => number;
  readonly maxEntries?: number;
}

/** Кэш ответов CMS в памяти процесса: TTL и ограничение размера. */
export class TtlCache {
  private readonly store = new Map<string, CacheRecord>();
  private readonly ttlMs: number;
  private readonly now: () => number;
  private readonly maxEntries: number;

  constructor(options: TtlCacheOptions) {
    this.ttlMs = options.ttlMs;
    this.now = options.now ?? Date.now;
    this.maxEntries = options.maxEntries ?? 500;
  }

  get<T>(key: string): T | undefined {
    const record = this.store.get(key);
    if (record === undefined) return undefined;
    if (record.expiresAt <= this.now()) {
      this.store.delete(key);
      return undefined;
    }
    return record.value as T;
  }

  set(key: string, value: unknown): void {
    if (this.store.size >= this.maxEntries) this.prune();
    this.store.set(key, { expiresAt: this.now() + this.ttlMs, value });
  }

  clear(): void {
    this.store.clear();
  }

  private prune(): void {
    const deadline = this.now();
    for (const [key, record] of this.store) {
      if (record.expiresAt <= deadline) this.store.delete(key);
    }
    if (this.store.size < this.maxEntries) return;
    const oldest = this.store.keys().next();
    if (!oldest.done) this.store.delete(oldest.value);
  }
}
