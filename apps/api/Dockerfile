# syntax=docker/dockerfile:1.7
#
# CodeCraft API image.
#
# The build context is the monorepo root (the API depends on the
# `@codecraft/shared` workspace), so build it with:
#
#   docker build -f apps/api/Dockerfile -t codecraft-api .
#
# Configuration is supplied at runtime only (DATABASE_URL, SUPABASE_URL, ...).
# No .env files or credentials are ever copied into the image.

ARG NODE_VERSION=20

# ---------------------------------------------------------------------------
# Stage 1: build shared + API from the monorepo root
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS builder

WORKDIR /app

ENV npm_config_fund=false \
    npm_config_audit=false \
    npm_config_update_notifier=false

# Workspace manifests first so dependency installation is cached independently
# of source changes.
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json

RUN npm ci --ignore-scripts

COPY packages/shared/tsconfig.json packages/shared/tsconfig.json
COPY packages/shared/src packages/shared/src
COPY apps/api/tsconfig.json apps/api/tsconfig.json
COPY apps/api/src apps/api/src

RUN npm run build -w @codecraft/shared \
    && npm run build -w @codecraft/api

# ---------------------------------------------------------------------------
# Stage 2: production-only dependencies (dev dependencies pruned)
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS prod-deps

WORKDIR /app

ENV npm_config_fund=false \
    npm_config_audit=false \
    npm_config_update_notifier=false

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json

RUN npm ci --omit=dev --ignore-scripts \
    && npm cache clean --force

# ---------------------------------------------------------------------------
# Stage 3: minimal runtime image
# ---------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS runtime

# tini runs as PID 1 so SIGTERM/SIGINT from `docker stop` reach the Node
# process and the app's graceful shutdown handler runs (and reaps zombies).
RUN apk add --no-cache tini

WORKDIR /app

# Runtime defaults; every value can be overridden with `docker run -e`.
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4000

COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json package.json

COPY --chown=node:node packages/shared/package.json packages/shared/package.json
COPY --from=builder --chown=node:node /app/packages/shared/dist packages/shared/dist

COPY --chown=node:node apps/api/package.json apps/api/package.json
COPY --from=builder --chown=node:node /app/apps/api/dist apps/api/dist

# Run as the unprivileged `node` user (uid/gid 1000) that ships with the image.
USER node

EXPOSE 4000

# Health is judged by the public API endpoint: 200 = API + database healthy,
# 503 = database unavailable. Uses Node's built-in fetch, so no curl needed.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "apps/api/dist/index.js"]
