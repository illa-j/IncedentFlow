# syntax=docker/dockerfile:1.7
FROM python:3.14-slim AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:0.12.17 /uv /uvx /bin/

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

FROM python:3.14-slim AS runtime

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH="/app/src" \
    PATH="/app/.venv/bin:$PATH"

RUN useradd --system --create-home --uid 10001 app

COPY --from=builder /app/.venv /app/.venv
COPY alembic.ini ./
COPY src ./src

RUN chown -R app:app /app

USER app
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.environ.get('PORT', '8000') + '/health', timeout=3)"

# Railway injects PORT; local Docker Compose keeps the 8000 default. HOST can
# be set to :: on legacy IPv6-only hosts; new Railway environments are
# dual-stack and accept the IPv4 default.
CMD ["sh", "-c", "exec uvicorn adapters.api.main:app --app-dir src --host \"${HOST:-0.0.0.0}\" --port \"${PORT:-8000}\" --workers \"${WEB_WORKERS:-1}\" --log-level \"${LOG_LEVEL:-info}\" --no-proxy-headers --no-server-header --timeout-graceful-shutdown 20"]
