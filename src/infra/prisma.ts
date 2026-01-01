import "dotenv/config";
import * as pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { databaseConfig } from "@/core/config/databaseConfig";
import { appConfig } from "@/core/config/appConfig";

const globalForPrisma = globalThis as unknown as {
	prisma: PrismaClient | undefined;
	pool: pg.Pool | undefined;
};

function createPrismaClient(): PrismaClient {
	if (!databaseConfig.isInitialized()) {
		throw new Error("Database config not initialized. Call databaseConfig.initialize() first.");
	}

	if (!databaseConfig.DATABASE_URL) {
		throw new Error("DATABASE_URL is not set after initialization");
	}

	const pool =
		globalForPrisma.pool ?? new pg.Pool({ connectionString: databaseConfig.DATABASE_URL });
	const adapter = new PrismaPg(pool);

	if (appConfig.NODE_ENV !== "production") {
		globalForPrisma.pool = pool;
	}

	return new PrismaClient({ adapter });
}

let _prisma: PrismaClient | undefined;

export function getPrisma(): PrismaClient {
	if (!_prisma) {
		_prisma = globalForPrisma.prisma ?? createPrismaClient();
		if (appConfig.NODE_ENV !== "production") {
			globalForPrisma.prisma = _prisma;
		}
	}
	return _prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
	get(_target, prop) {
		return Reflect.get(getPrisma(), prop);
	},
});

export type {
	Template,
	Thread,
	Checkpoint,
	Conversation,
	ConversationMessage,
} from "../../generated/prisma/client";
