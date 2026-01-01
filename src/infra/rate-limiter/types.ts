export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface QuotaConfig {
  dailyLimit: number;
  monthlyLimit: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterMs?: number;
}

export interface RateLimitEntry {
  count: number;
  windowStart: number;
}

export interface QuotaEntry {
  daily: { count: number; date: string };
  monthly: { count: number; month: string };
}

export const DEFAULT_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 60,
  windowMs: 60 * 1000,
};

export const DEFAULT_QUOTA: QuotaConfig = {
  dailyLimit: 1000,
  monthlyLimit: 30000,
};
