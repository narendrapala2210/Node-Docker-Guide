FROM node:22-alpine as base


# Stage 1: Build Stuff
FROM base as builder

WORKDIR /build

COPY package*.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json ./
COPY src/ src/

RUN npm run build

# Stage 2: Runner

FROM base as runner

WORKDIR /app

COPY --from=builder /build/package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /build/dist ./dist

CMD ["npm", "start"]