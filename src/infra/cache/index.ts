import { createHash } from "crypto";
import { logger } from "@/core/logger";
import { CacheEntry, CacheOptions } from "@/infra/cache/types";
import { DEFAULT_TTL_MS, DEFAULT_MAX_SIZE } from "@/infra/cache/constants";

export class MemoryCache<T> {
  private cache: Map<string, CacheEntry<T>> = new Map();
  private readonly ttlMs: number;
  private readonly maxSize: number;

  constructor(options: CacheOptions = {}) {
    this.ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
    this.maxSize = options.maxSize ?? DEFAULT_MAX_SIZE;
  }

  private generateKey(input: string): string {
    return createHash("sha256").update(input).digest("hex");
  }

  private isExpired(entry: CacheEntry<T>): boolean {
    return Date.now() > entry.expiresAt;
  }

  private evictExpired(): void {
    for (const [key, entry] of this.cache.entries()) {
      if (this.isExpired(entry)) {
        this.cache.delete(key);
      }
    }
  }

  private evictOldest(): void {
    if (this.cache.size <= this.maxSize) return;

    const entries = Array.from(this.cache.entries()).sort(
      ([, a], [, b]) => a.createdAt - b.createdAt
    );

    const toRemove = this.cache.size - this.maxSize;
    for (let i = 0; i < toRemove; i++) {
      this.cache.delete(entries[i][0]);
    }
  }

  get(input: string): T | null {
    const key = this.generateKey(input);
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    if (this.isExpired(entry)) {
      this.cache.delete(key);
      logger.debug({ key }, "Cache entry expired");
      return null;
    }

    logger.debug({ key }, "Cache hit");
    return entry.value;
  }

  set(input: string, value: T, customTtlMs?: number): void {
    this.evictExpired();
    this.evictOldest();

    const key = this.generateKey(input);
    const ttl = customTtlMs ?? this.ttlMs;

    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttl,
      createdAt: Date.now(),
    });

    logger.debug({ key, ttl }, "Cache set");
  }

  has(input: string): boolean {
    const key = this.generateKey(input);
    const entry = this.cache.get(key);

    if (!entry) return false;
    if (this.isExpired(entry)) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  delete(input: string): boolean {
    const key = this.generateKey(input);
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
    logger.debug("Cache cleared");
  }

  size(): number {
    this.evictExpired();
    return this.cache.size;
  }

  stats(): { size: number; maxSize: number; ttlMs: number } {
    return {
      size: this.size(),
      maxSize: this.maxSize,
      ttlMs: this.ttlMs,
    };
  }
}

export const agentCache = new MemoryCache<any>({
  ttlMs: 10 * 60 * 1000,
  maxSize: 500,
});
