# ---- build the React app ----
FROM node:26-alpine AS builder
WORKDIR /app
RUN echo "os-refresh 2026-11-30" && apk upgrade --no-cache
COPY frontend/ ./
RUN rm -rf node_modules dist && npm ci --no-audit --no-fund && npm run build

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
