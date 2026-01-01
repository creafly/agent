import { logger } from "@/core/logger";
import { appConfig } from "@/core/config/appConfig";
import {
	RateLimitEntry,
	QuotaEntry,
	RateLimitConfig,
	QuotaConfig,
	DEFAULT_RATE_LIMIT,
	RateLimitResult,
	DEFAULT_QUOTA,
} from "@/infra/rate-limiter/types";
import { RedisRateLimiter } from "./redis-rate-limiter";

export * from "./types";
export { RedisRateLimiter } from "./redis-rate-limiter";

export interface IRateLimiter {
	checkRateLimit(key: string): RateLimitResult | Promise<RateLimitResult>;
	checkQuota(
		key: string,
	):
		| { allowed: boolean; dailyRemaining: number; monthlyRemaining: number }
		| Promise<{ allowed: boolean; dailyRemaining: number; monthlyRemaining: number }>;
	consume(key: string): boolean | Promise<boolean>;
	reset(key: string): void | Promise<void>;
}

export class RateLimiter implements IRateLimiter {
	private rateLimits: Map<string, RateLimitEntry> = new Map();
	private quotas: Map<string, QuotaEntry> = new Map();
	private config: RateLimitConfig;
	private quotaConfig: QuotaConfig;

	constructor(
		rateLimitConfig: Partial<RateLimitConfig> = {},
		quotaConfig: Partial<QuotaConfig> = {},
	) {
		this.config = { ...DEFAULT_RATE_LIMIT, ...rateLimitConfig };
		this.quotaConfig = { ...DEFAULT_QUOTA, ...quotaConfig };
	}

	private getCurrentDate(): string {
		return new Date().toISOString().split("T")[0];
	}

	private getCurrentMonth(): string {
		const date = new Date();
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
	}

	private getOrCreateRateLimitEntry(key: string): RateLimitEntry {
		const now = Date.now();
		let entry = this.rateLimits.get(key);

		if (!entry || now - entry.windowStart >= this.config.windowMs) {
			entry = { count: 0, windowStart: now };
			this.rateLimits.set(key, entry);
		}

		return entry;
	}

	private getOrCreateQuotaEntry(key: string): QuotaEntry {
		const today = this.getCurrentDate();
		const month = this.getCurrentMonth();
		let entry = this.quotas.get(key);

		if (!entry) {
			entry = {
				daily: { count: 0, date: today },
				monthly: { count: 0, month },
			};
			this.quotas.set(key, entry);
		}

		if (entry.daily.date !== today) {
			entry.daily = { count: 0, date: today };
		}

		if (entry.monthly.month !== month) {
			entry.monthly = { count: 0, month };
		}

		return entry;
	}

	checkRateLimit(key: string): RateLimitResult {
		const entry = this.getOrCreateRateLimitEntry(key);
		const now = Date.now();
		const windowRemaining = this.config.windowMs - (now - entry.windowStart);
		const resetAt = entry.windowStart + this.config.windowMs;

		if (entry.count >= this.config.maxRequests) {
			logger.warn(
				{ key, count: entry.count, maxRequests: this.config.maxRequests },
				"Rate limit exceeded",
			);
			return {
				allowed: false,
				remaining: 0,
				resetAt,
				retryAfterMs: windowRemaining,
			};
		}

		return {
			allowed: true,
			remaining: this.config.maxRequests - entry.count,
			resetAt,
		};
	}

	checkQuota(key: string): {
		allowed: boolean;
		dailyRemaining: number;
		monthlyRemaining: number;
	} {
		const entry = this.getOrCreateQuotaEntry(key);

		const dailyRemaining = this.quotaConfig.dailyLimit - entry.daily.count;
		const monthlyRemaining = this.quotaConfig.monthlyLimit - entry.monthly.count;

		if (dailyRemaining <= 0) {
			logger.warn({ key, dailyCount: entry.daily.count }, "Daily quota exceeded");
			return { allowed: false, dailyRemaining: 0, monthlyRemaining };
		}

		if (monthlyRemaining <= 0) {
			logger.warn({ key, monthlyCount: entry.monthly.count }, "Monthly quota exceeded");
			return { allowed: false, dailyRemaining, monthlyRemaining: 0 };
		}

		return { allowed: true, dailyRemaining, monthlyRemaining };
	}

	consume(key: string): boolean {
		const rateLimitResult = this.checkRateLimit(key);
		if (!rateLimitResult.allowed) {
			return false;
		}

		const quotaResult = this.checkQuota(key);
		if (!quotaResult.allowed) {
			return false;
		}

		const rateLimitEntry = this.rateLimits.get(key)!;
		rateLimitEntry.count++;

		const quotaEntry = this.quotas.get(key)!;
		quotaEntry.daily.count++;
		quotaEntry.monthly.count++;

		logger.debug(
			{
				key,
				rateLimit: rateLimitEntry.count,
				dailyQuota: quotaEntry.daily.count,
				monthlyQuota: quotaEntry.monthly.count,
			},
			"Request consumed",
		);

		return true;
	}

	getUsage(key: string): {
		rateLimit: RateLimitResult;
		quota: {
			dailyRemaining: number;
			monthlyRemaining: number;
			dailyUsed: number;
			monthlyUsed: number;
		};
	} {
		const quotaEntry = this.getOrCreateQuotaEntry(key);

		return {
			rateLimit: this.checkRateLimit(key),
			quota: {
				dailyRemaining: this.quotaConfig.dailyLimit - quotaEntry.daily.count,
				monthlyRemaining: this.quotaConfig.monthlyLimit - quotaEntry.monthly.count,
				dailyUsed: quotaEntry.daily.count,
				monthlyUsed: quotaEntry.monthly.count,
			},
		};
	}

	reset(key: string): void {
		this.rateLimits.delete(key);
		this.quotas.delete(key);
		logger.info({ key }, "Rate limit and quota reset");
	}

	cleanup(): void {
		const now = Date.now();
		for (const [key, entry] of this.rateLimits.entries()) {
			if (now - entry.windowStart >= this.config.windowMs) {
				this.rateLimits.delete(key);
			}
		}
	}
}

export function createRateLimiter(
	rateLimitConfig: Partial<RateLimitConfig> = {},
	quotaConfig: Partial<QuotaConfig> = {},
): IRateLimiter {
	if (appConfig.REDIS_URL) {
		logger.info("Using Redis-based distributed rate limiter");
		return new RedisRateLimiter(rateLimitConfig, quotaConfig);
	}

	logger.info("Using in-memory rate limiter (not distributed)");
	return new RateLimiter(rateLimitConfig, quotaConfig);
}

let _rateLimiter: IRateLimiter | null = null;

export function getRateLimiter(): IRateLimiter {
	if (!_rateLimiter) {
		_rateLimiter = createRateLimiter();
	}
	return _rateLimiter;
}

export const rateLimiter = new RateLimiter();
