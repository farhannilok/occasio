# Builds everything Occasio runs on a server. docker-compose.yml picks what it needs:
#   api   the API, which also applies migrations and adds sample data
#   web   one of the websites, chosen with APP

FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable
# Downloads the dependencies first. They are kept until the lockfile changes.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile
# Next.js writes the address of the API into its build, so it cannot be changed later.
ENV API_URL=http://api:4000 NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
# One at a time, because a small server has little memory.
RUN pnpm exec turbo run build --concurrency=1
RUN pnpm --filter @occasio/api deploy --prod --legacy /out/api

FROM node:24-slim AS api
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out/api ./
USER node
CMD ["node", "dist/main.js"]

FROM node:24-slim AS web
WORKDIR /app
ARG APP
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 APP=$APP
# Pages made on the server ask the API too.
ENV API_URL=http://api:4000
COPY --from=build /app/apps/$APP/.next/standalone ./
COPY --from=build /app/apps/$APP/.next/static ./apps/$APP/.next/static
USER node
CMD ["sh", "-c", "exec node apps/$APP/server.js"]
