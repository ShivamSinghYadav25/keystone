# ---- build the React app ----
FROM node:26-alpine AS builder
WORKDIR /app
RUN echo "os-refresh 2026-11-30" && apk upgrade --no-cache
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- serve the static bundle ----
FROM node:26-alpine AS runtime
WORKDIR /app
RUN echo "os-refresh 2026-11-30" && apk upgrade --no-cache
ENV NODE_ENV=production \
    PORT=3000
COPY --from=builder /app/dist ./dist
COPY server.mjs ./server.mjs
RUN chown -R node:node /app
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
