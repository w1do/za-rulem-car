SHELL := /bin/bash
UV ?= uv
BACKEND := backend
SITE := site

.PHONY: dev test lint migrate seed-demo site-dev site-check

dev:
	cd $(BACKEND) && $(UV) run uvicorn app.main:app --reload --port 8000

test:
	cd $(BACKEND) && $(UV) run pytest -m "not integration" -q

lint:
	cd $(BACKEND) && $(UV) run ruff check . && $(UV) run mypy app

migrate:
	cd $(BACKEND) && $(UV) run alembic upgrade head

seed-demo:
	cd $(BACKEND) && $(UV) run python -m scripts.seed_demo

site-dev:
	cd $(SITE) && npm run dev

site-check:
	cd $(SITE) && npm run check && npm run lint && npm run test
