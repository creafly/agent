#!/usr/bin/env tsx
/**
 * Wrapper script for running Prisma CLI commands with Vault secrets.
 *
 * Usage:
 *   pnpm prisma:migrate   - Run migrations
 *   pnpm prisma:push      - Push schema to DB
 *   pnpm prisma:studio    - Open Prisma Studio
 *
 * Or directly:
 *   tsx scripts/prisma-with-vault.ts migrate deploy
 *   tsx scripts/prisma-with-vault.ts db push
 */

import "dotenv/config";
import { spawn } from "child_process";
import { createSecretLoader } from "../src/infra/vault";

async function main() {
	const args = process.argv.slice(2);

	if (args.length === 0) {
		console.error("Usage: prisma-with-vault.ts <prisma-command> [args...]");
		console.error("Example: prisma-with-vault.ts db push");
		process.exit(1);
	}

	if (!process.env.DATABASE_PASSWORD) {
		console.log("DATABASE_PASSWORD not in env, trying Vault...");

		try {
			const secretLoader = createSecretLoader("agent");
			await secretLoader.initialize();

			const password = secretLoader.getSecret("database_password", "DATABASE_PASSWORD");
			if (password) {
				process.env.DATABASE_PASSWORD = password;
				console.log("Loaded DATABASE_PASSWORD from Vault");
			}
		} catch (error) {
			console.warn("Could not load from Vault:", error);
		}
	}

	if (!process.env.DATABASE_PASSWORD) {
		console.error("");
		console.error("ERROR: DATABASE_PASSWORD is required");
		console.error("");
		console.error("Options:");
		console.error("  1. Add DATABASE_PASSWORD to .env file");
		console.error("  2. Set VAULT_ADDR and VAULT_TOKEN for Vault");
		console.error("  3. Export DATABASE_PASSWORD environment variable");
		console.error("");
		process.exit(1);
	}

	const host = process.env.DATABASE_HOST || "localhost";
	const port = process.env.DATABASE_PORT || "5432";
	const name = process.env.DATABASE_NAME || "agent";
	const user = process.env.DATABASE_USER || "postgres";
	const password = process.env.DATABASE_PASSWORD;
	const sslMode = process.env.DATABASE_SSL_MODE || "disable";

	const databaseUrl = `postgres://${user}:${encodeURIComponent(password)}@${host}:${port}/${name}?sslmode=${sslMode}`;

	process.env.DATABASE_URL = databaseUrl;

	console.log(`Running: prisma ${args.join(" ")}`);
	console.log(`Database: ${user}@${host}:${port}/${name}`);
	console.log("");

	const prisma = spawn("pnpm", ["prisma", ...args], {
		stdio: "inherit",
		env: process.env,
	});

	prisma.on("close", (code) => {
		process.exit(code ?? 0);
	});

	prisma.on("error", (error) => {
		console.error("Failed to run Prisma:", error);
		process.exit(1);
	});
}

main();
