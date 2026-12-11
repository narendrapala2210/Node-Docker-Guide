FROM node:22-alpine AS base

# Stage 1: Build
FROM base AS builder
WORKDIR /build

COPY package*.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json ./
COPY src/ src/
RUN npm run build

# Stage 2: Runner
FROM base AS runner
WORKDIR /app

COPY --from=builder /build/package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /build/dist ./dist
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["npm", "start"]

