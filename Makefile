.PHONY: dev build test lint typecheck setup-hooks clean install

# Development
dev:
	pnpm dev

# Build
build:
	pnpm build

# Testing
test:
	pnpm test

test-watch:
	pnpm test:watch

# Linting
lint:
	pnpm lint

lint-fix:
	pnpm lint:fix

# Type checking
typecheck:
	pnpm typecheck

# Database
db-generate:
	pnpm prisma generate

db-push:
	pnpm prisma db push

db-migrate:
	pnpm prisma migrate dev

db-studio:
	pnpm prisma studio

# Email development
email-dev:
	pnpm email:dev

# Setup
install:
	pnpm install

setup-hooks:
	git config core.hooksPath .githooks
	@echo "Git hooks configured to use .githooks directory"

# Clean
clean:
	rm -rf node_modules
	rm -rf dist
	rm -rf .turbo

# API server
start-api:
	pnpm start:api

# Help
help:
	@echo "Available targets:"
	@echo "  dev          - Run development server"
	@echo "  build        - Build the project"
	@echo "  test         - Run tests"
	@echo "  test-watch   - Run tests in watch mode"
	@echo "  lint         - Run ESLint"
	@echo "  lint-fix     - Run ESLint with auto-fix"
	@echo "  typecheck    - Run TypeScript type checking"
	@echo "  db-generate  - Generate Prisma client"
	@echo "  db-push      - Push Prisma schema to database"
	@echo "  db-migrate   - Run Prisma migrations"
	@echo "  db-studio    - Open Prisma Studio"
	@echo "  email-dev    - Run email development server"
	@echo "  install      - Install dependencies"
	@echo "  setup-hooks  - Configure git hooks"
	@echo "  clean        - Clean build artifacts"
	@echo "  start-api    - Start API server"
