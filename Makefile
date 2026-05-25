.DEFAULT_GOAL := help

.PHONY: help install lint test coverage build docker-test docker-build clean

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*##"}; {printf "  %-15s %s\n", $$1, $$2}'

install: ## Install dependencies (npm ci)
	npm ci

lint: ## Run ESLint
	npm run lint

test: ## Run test suite
	npm test

coverage: ## Run tests with coverage report
	npm run test:coverage

build: ## Generate distribution ZIP (dist/)
	npm run build

docker-test: ## Run test suite inside Docker
	docker compose run --rm test

docker-build: ## Generate distribution ZIP via Docker
	docker compose run --rm build

clean: ## Remove dist/, node_modules/, and generated artefacts
	rm -rf dist node_modules coverage
