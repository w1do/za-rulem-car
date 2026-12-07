SHELL := /bin/bash
UV ?= uv
BACKEND := backend

.PHONY: dev test lint migrate seed-demo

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
