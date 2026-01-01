import { logger } from "@/core/logger";
import { getRedisClient } from "@/infra/redis";
import {
	RateLimitConfig,
	QuotaConfig,
	DEFAULT_RATE_LIMIT,
	RateLimitResult,
	DEFAULT_QUOTA,
} from "./types";

const RATE_LIMIT_PREFIX = "rl:";
const QUOTA_DAILY_PREFIX = "quota:daily:";
const QUOTA_MONTHLY_PREFIX = "quota:monthly:";

export class RedisRateLimiter {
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

	private getSecondsUntilEndOfDay(): number {
		const now = new Date();
		const endOfDay = new Date(now);
		endOfDay.setHours(23, 59, 59, 999);
		return Math.ceil((endOfDay.getTime() - now.getTime()) / 1000);
	}

	private getSecondsUntilEndOfMonth(): number {
		const now = new Date();
		const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
		return Math.ceil((endOfMonth.getTime() - now.getTime()) / 1000);
	}

	async checkRateLimit(key: string): Promise<RateLimitResult> {
		try {
			const redis = await getRedisClient();
			if (!redis) {
				return {
					allowed: true,
					remaining: this.config.maxRequests,
					resetAt: Date.now() + this.config.windowMs,
				};
			}

			const redisKey = `${RATE_LIMIT_PREFIX}${key}`;
			const windowSeconds = Math.ceil(this.config.windowMs / 1000);

			const now = Date.now();
			const windowStart = now - this.config.windowMs;

			const multi = redis.multi();
			multi.zRemRangeByScore(redisKey, 0, windowStart);
			multi.zCard(redisKey);
			multi.expire(redisKey, windowSeconds);

			const results = await multi.exec();
			const count = typeof results?.[1] === "number" ? results[1] : 0;

			if (count >= this.config.maxRequests) {
				const oldestEntry = await redis.zRange(redisKey, 0, 0, { REV: false });
				const oldestTimestamp = oldestEntry.length > 0 ? parseInt(oldestEntry[0], 10) : now;
				const resetAt = oldestTimestamp + this.config.windowMs;

				logger.warn(
					{ key, count, maxRequests: this.config.maxRequests },
					"Rate limit exceeded (Redis)",
				);

				return {
					allowed: false,
					remaining: 0,
					resetAt,
					retryAfterMs: Math.max(0, resetAt - now),
				};
			}

			return {
				allowed: true,
				remaining: this.config.maxRequests - count,
				resetAt: now + this.config.windowMs,
			};
		} catch (error) {
			logger.error({ error, key }, "Redis rate limit check failed, allowing request");
			return {
				allowed: true,
				remaining: this.config.maxRequests,
				resetAt: Date.now() + this.config.windowMs,
			};
		}
	}

	async checkQuota(key: string): Promise<{
		allowed: boolean;
		dailyRemaining: number;
		monthlyRemaining: number;
	}> {
		try {
			const redis = await getRedisClient();
			if (!redis) {
				return {
					allowed: true,
					dailyRemaining: this.quotaConfig.dailyLimit,
					monthlyRemaining: this.quotaConfig.monthlyLimit,
				};
			}

			const today = this.getCurrentDate();
			const month = this.getCurrentMonth();

			const dailyKey = `${QUOTA_DAILY_PREFIX}${key}:${today}`;
			const monthlyKey = `${QUOTA_MONTHLY_PREFIX}${key}:${month}`;

			const [dailyCount, monthlyCount] = await Promise.all([
				redis.get(dailyKey).then((v) => parseInt(v || "0", 10)),
				redis.get(monthlyKey).then((v) => parseInt(v || "0", 10)),
			]);

			const dailyRemaining = this.quotaConfig.dailyLimit - dailyCount;
			const monthlyRemaining = this.quotaConfig.monthlyLimit - monthlyCount;

			if (dailyRemaining <= 0) {
				logger.warn({ key, dailyCount }, "Daily quota exceeded (Redis)");
				return { allowed: false, dailyRemaining: 0, monthlyRemaining };
			}

			if (monthlyRemaining <= 0) {
				logger.warn({ key, monthlyCount }, "Monthly quota exceeded (Redis)");
				return { allowed: false, dailyRemaining, monthlyRemaining: 0 };
			}

			return { allowed: true, dailyRemaining, monthlyRemaining };
		} catch (error) {
			logger.error({ error, key }, "Redis quota check failed, allowing request");
			return {
				allowed: true,
				dailyRemaining: this.quotaConfig.dailyLimit,
				monthlyRemaining: this.quotaConfig.monthlyLimit,
			};
		}
	}

	async consume(key: string): Promise<boolean> {
		const rateLimitResult = await this.checkRateLimit(key);
		if (!rateLimitResult.allowed) {
			return false;
		}

		const quotaResult = await this.checkQuota(key);
		if (!quotaResult.allowed) {
			return false;
		}

		try {
			const redis = await getRedisClient();
			if (!redis) {
				return true;
			}

			const now = Date.now();
			const today = this.getCurrentDate();
			const month = this.getCurrentMonth();
			const windowSeconds = Math.ceil(this.config.windowMs / 1000);

			const rateLimitKey = `${RATE_LIMIT_PREFIX}${key}`;
			const dailyKey = `${QUOTA_DAILY_PREFIX}${key}:${today}`;
			const monthlyKey = `${QUOTA_MONTHLY_PREFIX}${key}:${month}`;

			const multi = redis.multi();

			multi.zAdd(rateLimitKey, { score: now, value: now.toString() });
			multi.expire(rateLimitKey, windowSeconds);

			multi.incr(dailyKey);
			multi.expire(dailyKey, this.getSecondsUntilEndOfDay());
			multi.incr(monthlyKey);
			multi.expire(monthlyKey, this.getSecondsUntilEndOfMonth());

			await multi.exec();

			logger.debug({ key }, "Request consumed (Redis)");
			return true;
		} catch (error) {
			logger.error({ error, key }, "Redis consume failed");
			return true;
		}
	}

	async reset(key: string): Promise<void> {
		try {
			const redis = await getRedisClient();
			if (!redis) return;

			const today = this.getCurrentDate();
			const month = this.getCurrentMonth();

			await redis.del([
				`${RATE_LIMIT_PREFIX}${key}`,
				`${QUOTA_DAILY_PREFIX}${key}:${today}`,
				`${QUOTA_MONTHLY_PREFIX}${key}:${month}`,
			]);

			logger.info({ key }, "Rate limit and quota reset (Redis)");
		} catch (error) {
			logger.error({ error, key }, "Redis reset failed");
		}
	}
}
