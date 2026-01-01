import "dotenv/config";
import { MemorySaver } from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { databaseConfig } from "@/core/config/databaseConfig";

export async function createCheckpointer(): Promise<
  PostgresSaver | MemorySaver
> {
  const isTest =
    process.env.NODE_ENV === "test" || process.env.USE_MEMORY_CHECKPOINTER;

  if (isTest || !databaseConfig.DATABASE_URL) {
    return new MemorySaver();
  }

  const checkpointer = PostgresSaver.fromConnString(
    databaseConfig.DATABASE_URL
  );

  await checkpointer.setup();

  return checkpointer;
}

let checkpointerInstance: PostgresSaver | MemorySaver | null = null;

export async function getCheckpointer(): Promise<PostgresSaver | MemorySaver> {
  if (!checkpointerInstance) {
    checkpointerInstance = await createCheckpointer();
  }
  return checkpointerInstance;
}

export function resetCheckpointer(): void {
  checkpointerInstance = null;
}

export function createThreadConfig(
  threadId: string,
  userId?: string,
  tenantId?: string
): {
  configurable: {
    thread_id: string;
    user_id?: string;
    tenant_id?: string;
  };
} {
  return {
    configurable: {
      thread_id: threadId,
      ...(userId && { user_id: userId }),
      ...(tenantId && { tenant_id: tenantId }),
    },
  };
}
