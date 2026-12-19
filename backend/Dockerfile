FROM python:3.13-slim AS base

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
WORKDIR /app
ENV UV_LINK_MODE=copy

COPY pyproject.toml uv.lock ./

FROM base AS prod
RUN uv sync --frozen --no-dev
COPY main.py schemas.py ./
COPY config ./config
COPY models ./models
COPY routes ./routes
CMD ["uv", "run", "--no-dev", "fastapi", "run", "main.py", "--host", "0.0.0.0", "--port", "8000"]