import { createClient, RedisClientType } from "redis";
import { logger } from "@/core/logger";
import { appConfig } from "@/core/config/appConfig";

let redisClient: RedisClientType | null = null;
let isConnecting = false;
let connectionPromise: Promise<RedisClientType> | null = null;

export async function getRedisClient(): Promise<RedisClientType | null> {
	if (!appConfig.REDIS_URL) {
		logger.debug("Redis URL not configured, using in-memory fallback");
		return null;
	}

	if (redisClient?.isOpen) {
		return redisClient;
	}

	if (isConnecting && connectionPromise) {
		return connectionPromise;
	}

	isConnecting = true;
	connectionPromise = connectToRedis();

	try {
		redisClient = await connectionPromise;
		return redisClient;
	} finally {
		isConnecting = false;
		connectionPromise = null;
	}
}

async function connectToRedis(): Promise<RedisClientType> {
	const client = createClient({
		url: appConfig.REDIS_URL,
		socket: {
			reconnectStrategy: (retries) => {
				if (retries > 10) {
					logger.error("Redis max reconnection attempts reached");
					return new Error("Max reconnection attempts reached");
				}
				return Math.min(retries * 100, 3000);
			},
		},
	});

	client.on("error", (err) => {
		logger.error({ error: err.message }, "Redis client error");
	});

	client.on("connect", () => {
		logger.info("Redis client connected");
	});

	client.on("reconnecting", () => {
		logger.warn("Redis client reconnecting");
	});

	await client.connect();
	return client as RedisClientType;
}

export async function closeRedisClient(): Promise<void> {
	if (redisClient?.isOpen) {
		await redisClient.quit();
		redisClient = null;
		logger.info("Redis client closed");
	}
}

export async function isRedisAvailable(): Promise<boolean> {
	try {
		const client = await getRedisClient();
		if (!client) return false;
		await client.ping();
		return true;
	} catch {
		return false;
	}
}
