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
  if (!databaseConfig.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const pool =
    globalForPrisma.pool ??
    new pg.Pool({ connectionString: databaseConfig.DATABASE_URL });
  const adapter = new PrismaPg(pool);

  if (appConfig.NODE_ENV !== "production") {
    globalForPrisma.pool = pool;
  }

  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (appConfig.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export type {
  Template,
  Thread,
  Checkpoint,
} from "../../generated/prisma/client";
