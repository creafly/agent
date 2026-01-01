import { FastifyPluginAsync, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { logger } from "@/core/logger";
import { appConfig } from "@/core/config/appConfig";
import { getRedisClient } from "@/infra/redis";

const IP_RATE_LIMIT_WINDOW_MS = 60 * 1000;
const IP_RATE_LIMIT_MAX_REQUESTS = 100;
const IP_RATE_LIMIT_BLOCK_DURATION_MS = 5 * 60 * 1000;

interface IpLimitEntry {
	count: number;
	windowStart: number;
	blocked?: boolean;
	blockedUntil?: number;
}

const ipLimits = new Map<string, IpLimitEntry>();

const REDIS_IP_LIMIT_PREFIX = "ip_rl:";
const REDIS_IP_BLOCK_PREFIX = "ip_block:";

function getClientIp(request: FastifyRequest): string {
	if (appConfig.NODE_ENV === "production") {
		const forwardedFor = request.headers["x-forwarded-for"];
		if (forwardedFor) {
			const ips = Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor.split(",")[0];
			return ips.trim();
		}

		const realIp = request.headers["x-real-ip"];
		if (realIp) {
			return Array.isArray(realIp) ? realIp[0] : realIp;
		}
	}

	return request.ip || "unknown";
}

async function checkRateLimitRedis(
	ip: string,
): Promise<{ allowed: boolean; remaining: number; blockedUntil?: number }> {
	try {
		const redis = await getRedisClient();
		if (!redis) {
			return checkRateLimitInMemory(ip);
		}

		const blockKey = `${REDIS_IP_BLOCK_PREFIX}${ip}`;
		const limitKey = `${REDIS_IP_LIMIT_PREFIX}${ip}`;
		const now = Date.now();
		const windowSeconds = Math.ceil(IP_RATE_LIMIT_WINDOW_MS / 1000);

		const blockedUntil = await redis.get(blockKey);
		if (blockedUntil) {
			const blockedUntilMs = parseInt(blockedUntil, 10);
			if (now < blockedUntilMs) {
				return { allowed: false, remaining: 0, blockedUntil: blockedUntilMs };
			}
			await redis.del(blockKey);
		}

		const windowStart = now - IP_RATE_LIMIT_WINDOW_MS;

		const multi = redis.multi();
		multi.zRemRangeByScore(limitKey, 0, windowStart);
		multi.zCard(limitKey);
		multi.zAdd(limitKey, { score: now, value: now.toString() });
		multi.expire(limitKey, windowSeconds * 2);

		const results = await multi.exec();
		const count = typeof results?.[1] === "number" ? results[1] : 0;

		if (count >= IP_RATE_LIMIT_MAX_REQUESTS) {
			const blockUntil = now + IP_RATE_LIMIT_BLOCK_DURATION_MS;
			await redis.set(blockKey, blockUntil.toString(), {
				PX: IP_RATE_LIMIT_BLOCK_DURATION_MS,
			});

			logger.warn({ ip, count }, "IP rate limit exceeded, blocking");
			return { allowed: false, remaining: 0, blockedUntil: blockUntil };
		}

		return {
			allowed: true,
			remaining: IP_RATE_LIMIT_MAX_REQUESTS - count - 1,
		};
	} catch (error) {
		logger.error({ error, ip }, "Redis IP rate limit check failed, falling back to in-memory");
		return checkRateLimitInMemory(ip);
	}
}

function checkRateLimitInMemory(ip: string): {
	allowed: boolean;
	remaining: number;
	blockedUntil?: number;
} {
	const now = Date.now();
	let entry = ipLimits.get(ip);

	if (entry?.blocked && entry.blockedUntil) {
		if (now < entry.blockedUntil) {
			return { allowed: false, remaining: 0, blockedUntil: entry.blockedUntil };
		}
		entry.blocked = false;
		entry.blockedUntil = undefined;
	}

	if (!entry || now - entry.windowStart >= IP_RATE_LIMIT_WINDOW_MS) {
		entry = { count: 0, windowStart: now };
		ipLimits.set(ip, entry);
	}

	entry.count++;

	if (entry.count > IP_RATE_LIMIT_MAX_REQUESTS) {
		entry.blocked = true;
		entry.blockedUntil = now + IP_RATE_LIMIT_BLOCK_DURATION_MS;
		logger.warn({ ip, count: entry.count }, "IP rate limit exceeded, blocking (in-memory)");
		return { allowed: false, remaining: 0, blockedUntil: entry.blockedUntil };
	}

	return {
		allowed: true,
		remaining: IP_RATE_LIMIT_MAX_REQUESTS - entry.count,
	};
}

function cleanupInMemoryStore(): void {
	const now = Date.now();
	for (const [ip, entry] of ipLimits.entries()) {
		if (now - entry.windowStart >= IP_RATE_LIMIT_WINDOW_MS && !entry.blocked) {
			ipLimits.delete(ip);
		}
		if (entry.blocked && entry.blockedUntil && now >= entry.blockedUntil) {
			ipLimits.delete(ip);
		}
	}
}

setInterval(cleanupInMemoryStore, 60 * 1000);

const ipRateLimiterPlugin: FastifyPluginAsync = async (app) => {
	app.addHook("onRequest", async (request, reply) => {
		if (request.url === "/health" || request.url === "/ready" || request.url === "/live") {
			return;
		}

		const ip = getClientIp(request);
		const result = await checkRateLimitRedis(ip);

		reply.header("X-RateLimit-Limit", IP_RATE_LIMIT_MAX_REQUESTS);
		reply.header("X-RateLimit-Remaining", Math.max(0, result.remaining));

		if (!result.allowed) {
			const retryAfter = result.blockedUntil
				? Math.ceil((result.blockedUntil - Date.now()) / 1000)
				: Math.ceil(IP_RATE_LIMIT_WINDOW_MS / 1000);

			reply.header("Retry-After", retryAfter);
			reply.header(
				"X-RateLimit-Reset",
				result.blockedUntil || Date.now() + IP_RATE_LIMIT_WINDOW_MS,
			);

			logger.warn({ ip, blockedUntil: result.blockedUntil }, "Request blocked by IP rate limiter");

			reply.status(429).send({
				error: "Too Many Requests",
				message: "Rate limit exceeded. Please try again later.",
				retryAfter,
			});
			return;
		}
	});
};

export const ipRateLimiter = fp(ipRateLimiterPlugin, {
	name: "ip-rate-limiter",
});

export function getIpRateLimitStatus(ip: string): IpLimitEntry | undefined {
	return ipLimits.get(ip);
}

export async function unblockIp(ip: string): Promise<void> {
	ipLimits.delete(ip);

	try {
		const redis = await getRedisClient();
		if (redis) {
			await redis.del(`${REDIS_IP_BLOCK_PREFIX}${ip}`);
			await redis.del(`${REDIS_IP_LIMIT_PREFIX}${ip}`);
		}
	} catch (error) {
		logger.error({ error, ip }, "Failed to unblock IP in Redis");
	}

	logger.info({ ip }, "IP manually unblocked");
}
