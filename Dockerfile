# syntax=docker/dockerfile:1

FROM node:22-slim AS base
RUN npm install -g pnpm@12.26.0
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
# No secrets are needed at build time: the environment is validated lazily at runtime.
RUN pnpm build

# One-shot job (docker compose "setup" service): migrations, seed data, storage bucket.
FROM build AS tools
CMD ["sh", "-c", "pnpm db:migrate && pnpm db:seed && pnpm storage:init"]

FROM node:22-slim AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
RUN groupadd --system app && useradd --system --gid app app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
USER app
EXPOSE 3000
CMD ["node", "server.js"]
