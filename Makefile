SHELL := /bin/bash
UV ?= uv
BACKEND := backend
SITE := site
SITE_PORT ?= 4390
# Порт боевого превью: запуск с локальной CMS на нём требует подтверждения.
SITE_PUBLIC_PORT ?= 4390
# Окружение сайта и секреты — вне git; нет файла — старт на значениях, вшитых в сборку.
SITE_ENV_FILE ?= $(SITE)/.env.runtime
SITE_ENTRY := $(SITE)/dist/server/entry.mjs
SITE_LOG := $(SITE)/.server.log

.PHONY: dev test lint migrate seed-demo site-dev site-check site-build site-restart site-redeploy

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

site-build:
	cd $(SITE) && npm run build

# Окружение берётся из SITE_ENV_FILE (set -a), в командах секретов нет. CMS/SITE-значения
# вшиваются в сборку через import.meta.env (site/src/lib/env.ts), при запуске переменные
# процесса приоритетнее. Локальная CMS на боевом порту требует подтверждения:
# SITE_ALLOW_LOCAL_CMS=1 или ответ «y» в интерактиве.
site-restart:
	@test -f $(SITE_ENTRY) || { echo "Нет $(SITE_ENTRY): сначала выполните make site-build" >&2; exit 1; }
	@set -eu; \
	if [ -f "$(SITE_ENV_FILE)" ]; then \
	  echo "Окружение из $(SITE_ENV_FILE)"; \
	  set -a; . "$(SITE_ENV_FILE)"; set +a; \
	else \
	  echo "Внимание: окружение не задано — $(SITE_ENV_FILE) нет; сайт возьмёт локальную CMS из сборки, запускайте с боевыми CMS_BASE_URL/CMS_API_KEY/SITE_URL или создайте $(SITE_ENV_FILE)" >&2; \
	fi; \
	host="$${HOST:-127.0.0.1}"; \
	port=$(SITE_PORT); \
	if [ "$(origin SITE_PORT)" = "file" ] && [ -n "$${PORT:-}" ]; then port="$$PORT"; fi; \
	cms="$${CMS_BASE_URL:-}"; \
	if printf '%s' "$$cms" | grep -Eq '^https?://(127\.0\.0\.1|localhost)([:/]|$$)'; then \
	  if [ "$$port" != "$(SITE_PUBLIC_PORT)" ]; then \
	    echo "Внимание: CMS_BASE_URL=$$cms — локальная CMS; порт $$port тестовый, продолжаю" >&2; \
	  elif [ "$${SITE_ALLOW_LOCAL_CMS:-0}" = "1" ]; then \
	    echo "Внимание: локальная CMS на боевом порту $$port — запуск разрешён SITE_ALLOW_LOCAL_CMS=1" >&2; \
	  elif [ -t 0 ]; then \
	    read -r -p "CMS_BASE_URL=$$cms — локальная CMS на порту $$port; продолжить? [y/N] " answer || answer=""; \
	    case "$$answer" in y|Y|yes) ;; *) echo "Отменено; осознанный запуск — SITE_ALLOW_LOCAL_CMS=1" >&2; exit 1;; esac; \
	  else \
	    echo "Ошибка: CMS_BASE_URL=$$cms указывает на локальную CMS, а порт $$port — боевой превью. Задайте боевые CMS_BASE_URL/CMS_API_KEY/SITE_URL в $(SITE_ENV_FILE) или окружении; осознанный запуск — SITE_ALLOW_LOCAL_CMS=1" >&2; \
	    exit 1; \
	  fi; \
	fi; \
	pids=""; \
	for _ in 1 2 3 4 5 6 7 8 9 10; do \
	  pids=$$(ss -H -lptn "sport = :$$port" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); \
	  [ -n "$$pids" ] || break; \
	  echo "Останавливаю процесс на порту $$port: $$pids"; \
	  kill $$pids 2>/dev/null || true; \
	  sleep 0.3; \
	done; \
	[ -z "$$pids" ] || { echo "Порт $$port не освободился: $$pids" >&2; exit 1; }; \
	cd $(SITE); \
	HOST="$$host" PORT="$$port" setsid nohup node dist/server/entry.mjs > .server.log 2>&1 < /dev/null & \
	pid=$$!; \
	for _ in $$(seq 1 50); do \
	  if curl -fsS -o /dev/null "http://127.0.0.1:$$port/robots.txt"; then \
	    echo "Сайт поднят: pid $$pid, http://127.0.0.1:$$port, лог $(SITE_LOG)"; exit 0; \
	  fi; \
	  kill -0 $$pid 2>/dev/null || break; \
	  sleep 0.2; \
	done; \
	echo "Сайт не поднялся на порту $$port; последние строки $(SITE_LOG):" >&2; \
	tail -n 20 .server.log >&2 || true; \
	kill $$pid 2>/dev/null || true; \
	exit 1

# Сборка меняет хеши в dist/client/_astro: без перезапуска процесса старый HTML ссылается на исчезнувшие файлы.
site-redeploy: site-build site-restart
