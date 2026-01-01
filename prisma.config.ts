import "dotenv/config";
import { defineConfig } from "prisma/config";

function buildDatabaseURL(): string {
	const host = process.env["DATABASE_HOST"] || "localhost";
	const port = process.env["DATABASE_PORT"] || "5432";
	const name = process.env["DATABASE_NAME"] || "agent";
	const user = process.env["DATABASE_USER"] || "postgres";
	const password = process.env["DATABASE_PASSWORD"];
	const sslMode = process.env["DATABASE_SSL_MODE"] || "disable";

	if (!password) {
		console.error("ERROR: DATABASE_PASSWORD is not set.");
		console.error("");
		console.error("Add to your .env file:");
		console.error("  DATABASE_PASSWORD=your_password");
		console.error("");
		console.error("Or set environment variable:");
		console.error("  export DATABASE_PASSWORD=your_password");
		process.exit(1);
	}

	return `postgres://${user}:${encodeURIComponent(password)}@${host}:${port}/${name}?sslmode=${sslMode}`;
}

export default defineConfig({
	schema: "prisma/schema.prisma",
	migrations: {
		path: "prisma/migrations",
	},
	datasource: {
		url: buildDatabaseURL(),
	},
});
