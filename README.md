# Node-Docker-Guide

A production-ready **Node.js + Express 5 + TypeScript** modular monolith designed as a hands-on guide to learning Docker from **basics to advanced concepts**.

---

## Table of Contents

1. [Project Overview & Local Setup](#1-project-overview--local-setup)
2. [Docker Core Concepts (Image vs Container)](#2-docker-core-concepts-image-vs-container)
3. [Understanding `.dockerignore` & `Dockerfile`](#3-understanding-dockerignore--dockerfile)
4. [Basic Docker Commands (Images & Containers)](#4-basic-docker-commands-images--containers)
5. [Intermediate Docker (Env, Ports, Networking, Volumes, Healthchecks)](#5-intermediate-docker-env-ports-networking-volumes-healthchecks)
6. [Advanced Docker (Optimization, Security, Debugging, Compose, Cleanup)](#6-advanced-docker-optimization-security-debugging-compose-cleanup)
7. [Quick Command Cheat Sheet](#7-quick-command-cheat-sheet)

---

## 1. Project Overview & Local Setup

### Endpoints

| Method | Path      | Description                                      |
| ------ | --------- | ------------------------------------------------ |
| `GET`  | `/`       | Returns app name, version, environment, and time |
| `GET`  | `/health` | Healthcheck endpoint returning service status    |

### Prerequisites

- **Node.js** `>= 20.0.0` (uses `node:22-alpine` in Docker)
- **Docker** (Docker Desktop on Windows/macOS or Docker Engine on Linux)

### Local Scripts (Without Docker)

```bash
npm install          # Install all dependencies
npm run dev          # Start development server with hot reload (tsx watch)
npm run build        # Compile TypeScript (tsconfig.build.json -> dist/)
npm start            # Run compiled app (node dist/server.js)
npm run typecheck    # Run TypeScript type checking
npm run lint         # Run ESLint
npm test             # Run Vitest test suite
```

---

## 2. Docker Core Concepts (Image vs Container)

| Concept        | What It Is                                             | Analogy                    |
| -------------- | ------------------------------------------------------ | -------------------------- |
| **Dockerfile** | Text file with step-by-step build instructions         | A recipe / blueprint       |
| **Image**      | Read-only, immutable package of app + runtime + deps   | A class / compiled binary  |
| **Container**  | Live, isolated running instance created from an image  | An object / running app    |
| **Layer**      | Cached filesystem snapshot created by each instruction | Stacked transparent sheets |
| **Registry**   | Storage for sharing images (e.g., Docker Hub, GHCR)    | GitHub, but for images     |

### Key Differences: Image vs Container

- **An Image is static; a Container is dynamic.** You build an image once and can launch 1 or 100 containers from it.
- **Immutability:** Every container gets a thin **writable layer** on top of the read-only image layers. When a container is deleted (`docker rm`), anything written inside its writable layer is lost unless stored in a **volume**.
- **Layer Caching:** Docker caches each instruction in a `Dockerfile`. If a line doesn't change (e.g., `COPY package*.json ./` and `RUN npm ci`), Docker reuses the cached layer. Changing a file invalidates that layer and **every instruction after it**—which is why dependencies are copied and installed before `COPY src/ src/`.

---

## 3. Understanding `.dockerignore` & `Dockerfile`

### Why `.dockerignore` Matters

Before `docker build` runs, the Docker CLI sends the directory (the **build context**) to the Docker daemon. `.dockerignore` excludes unnecessary or sensitive files so builds are faster and secrets never enter the image:

- `node_modules` & `dist`: Rebuilt cleanly inside the container for Linux/Alpine.
- `.git`: Prevents shipping repository history and keeps the context small.
- `.env` & `.env.*`: Prevents baking local secrets into image layers (inject env vars at runtime instead).
- `tests/`, `*.log`, IDE configs: Not needed in production builds.

### Walkthrough of This Project's `Dockerfile`

This project uses a **multi-stage build** (`base` -> `builder` -> `runner`) so TypeScript and devDependencies (`eslint`, `vitest`, `tsx`, `typescript`) are used to compile the code, then left behind:

```dockerfile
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
```

Line-by-line breakdown:

1. `FROM node:22-alpine AS base` — Uses lightweight Alpine Linux with Node.js 22 as a shared base stage.
2. `FROM base AS builder` — Starts Stage 1 (named `builder`) for installing all dependencies and compiling TypeScript.
3. `WORKDIR /build` — Sets `/build` as the working directory inside `builder`.
4. `COPY package*.json ./` + `RUN npm ci` — Copies `package.json` & `package-lock.json` first and installs exact lockfile versions for reproducible builds and optimal caching.
5. `COPY tsconfig.json tsconfig.build.json ./` + `COPY src/ src/` — Copies TypeScript configs (`tsconfig.build.json` extends `tsconfig.json`) and source files.
6. `RUN npm run build` — Compiles `src/` into `/build/dist/`.
7. `FROM base AS runner` — Starts Stage 2 (a clean image without `builder`'s source files or dev tools).
8. `WORKDIR /app` — Sets `/app` as the runtime working directory.
9. `COPY --from=builder /build/package*.json ./` + `RUN npm ci --omit=dev` — Installs **only** runtime dependencies (`express`, `pino`, `zod`, etc.).
10. `COPY --from=builder /build/dist ./dist` — Copies only the compiled JavaScript output from `builder`.
11. `HEALTHCHECK ...` — Periodically runs a Node `fetch()` check against `/health` on `process.env.PORT || 3000`.
12. `CMD ["npm", "start"]` — Defines the default command executed when the container starts.

> **Important Runtime Note (`NODE_ENV`):**
> In `src/config/app.config.ts`, `NODE_ENV` defaults to `development`, which enables `pino-pretty` in `src/utils/logger.ts`. Because `pino-pretty` is a `devDependency` (omitted by `npm ci --omit=dev`), always pass `-e NODE_ENV=production` when running this image unless `ENV NODE_ENV=production` is set in the `Dockerfile`.

---

## 4. Basic Docker Commands (Images & Containers)

### Building & Managing Images

```bash
# Build an image from the Dockerfile in the current directory (.)
docker build -t node-docker-guide:1.0.0 .

# Build with a "latest" tag as well
docker build -t node-docker-guide:latest .

# Build without using the layer cache (useful for clean rebuilds)
docker build --no-cache -t node-docker-guide:latest .

# List all local images
docker images

# Inspect layers and size breakdown of an image
docker history node-docker-guide:latest

# Add another tag to an existing image (e.g., for pushing to Docker Hub)
docker tag node-docker-guide:1.0.0 username/node-docker-guide:1.0.0

# Pull an image from Docker Hub
docker pull node:22-alpine

# Remove an image (fails if a container still references it)
docker rmi node-docker-guide:1.0.0

# Force remove an image
docker rmi -f node-docker-guide:1.0.0
```

### Running & Managing Containers

```bash
# Run a container in the foreground (terminal stays attached)
docker run -p 3000:3000 -e NODE_ENV=production node-docker-guide:latest

# Run in detached mode (-d), named, with port mapping and production env
docker run -d \
  --name node-api \
  -p 3000:3000 \
  -e NODE_ENV=production \
  node-docker-guide:latest

# Run an ephemeral container (--rm deletes the container automatically when it stops)
docker run --rm -p 3000:3000 -e NODE_ENV=production node-docker-guide:latest

# List currently running containers
docker ps

# List ALL containers (including stopped/exited ones)
docker ps -a

# Verify the running app
curl http://localhost:3000/
curl http://localhost:3000/health

# View container logs
docker logs node-api

# Stream live logs (-f = follow, --tail = last N lines)
docker logs -f --tail 50 node-api

# Open an interactive shell inside a running container (Alpine uses sh, not bash)
docker exec -it node-api sh

# Run a one-off command inside a running container
docker exec node-api node -v

# Stop, start, and restart a container
docker stop node-api
docker start node-api
docker restart node-api

# Remove a stopped container
docker rm node-api

# Force stop and remove a running container in one command
docker rm -f node-api
```

### Common `docker run` Flags Explained

| Flag                 | Meaning                                                        |
| -------------------- | -------------------------------------------------------------- |
| `-d`                 | Detached mode: runs the container in the background            |
| `-p <host>:<cont>`   | Publishes container port `<cont>` to `<host>` on your machine  |
| `--name <name>`      | Assigns a memorable name instead of a random one               |
| `--rm`               | Automatically removes the container when it exits              |
| `-e KEY=VAL`         | Sets an environment variable inside the container              |
| `--env-file .env`    | Loads multiple environment variables from a file               |
| `--restart <policy>` | Restart policy: `no`, `always`, `on-failure`, `unless-stopped` |

---

## 5. Intermediate Docker (Env, Ports, Networking, Volumes, Healthchecks)

### Environment Variables & Configuration

Never hardcode secrets or environment-specific values in an image. Pass them at runtime:

```bash
# Inline environment variables
docker run -d --name node-api -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e LOG_LEVEL=info \
  node-docker-guide:latest

# Using an env file (start by copying .env.example to .env)
docker run -d --name node-api -p 3000:3000 \
  --env-file .env \
  -e NODE_ENV=production \
  node-docker-guide:latest
```

All env vars are validated at startup using Zod in `src/config/app.config.ts`. Invalid values fail fast with a clear error message.

### Ports & Docker Networking

By default, containers run on an isolated `bridge` network and are unreachable from your host unless ports are published (`-p`).

```bash
# Map host port 8080 to container port 3000
docker run -d --name node-api -p 8080:3000 -e NODE_ENV=production node-docker-guide:latest
# App is now reachable at http://localhost:8080

# Map host port 8080 to container port 4000 when overriding PORT
docker run -d --name node-api -p 8080:4000 \
  -e NODE_ENV=production \
  -e PORT=4000 \
  node-docker-guide:latest
```

**Container-to-Container Networking (Custom Bridge Network):**

Containers on the default `bridge` network can only communicate by IP, whereas containers on a **user-defined bridge network** get automatic DNS resolution by container name:

```bash
# Create a custom network
docker network create app-net

# List networks
docker network ls

# Attach containers to the network
docker run -d --name node-api --network app-net -p 3000:3000 -e NODE_ENV=production node-docker-guide:latest

# Another container on app-net can reach the API via http://node-api:3000/health
docker run --rm --network app-net alpine/curl http://node-api:3000/health

# Inspect network details (connected containers, IPs, subnet)
docker network inspect app-net
```

### Volumes & Bind Mounts (Data Persistence)

Container filesystems are ephemeral. Docker provides two main ways to persist or share data:

| Type             | Command Flag               | Best Used For                                    |
| ---------------- | -------------------------- | ------------------------------------------------ |
| **Named Volume** | `-v my-data:/app/data`     | Persistent production data (DBs, uploads, state) |
| **Bind Mount**   | `-v "$(pwd)/src:/app/src"` | Local development (live code sharing from host)  |
| **tmpfs Mount**  | `--tmpfs /app/tmp`         | Sensitive or temporary in-memory files (Linux)   |

```bash
# Create and manage named volumes
docker volume create app-logs
docker volume ls
docker volume inspect app-logs
docker volume rm app-logs

# Mount a named volume into a container
docker run -d --name node-api -v app-logs:/app/logs -p 3000:3000 -e NODE_ENV=production node-docker-guide:latest
```

### Healthchecks & Graceful Shutdown

1. **Healthchecks:**
   Docker runs the `HEALTHCHECK` command every `--interval` (30s). A container transitions through `starting` -> `healthy` (or `unhealthy` after `--retries` failures):

   ```bash
   # Check health status in `docker ps` (STATUS column shows "(healthy)")
   docker ps

   # Inspect detailed healthcheck logs & exit codes
   docker inspect --format='{{json .State.Health}}' node-api
   ```

2. **Graceful Shutdown (`SIGTERM`):**
   `docker stop` sends `SIGTERM` to PID 1 inside the container, waits 10 seconds (configurable via `-t`), and then sends `SIGKILL`.
   - `src/server.ts` listens for `SIGINT` and `SIGTERM` to close active HTTP connections cleanly.
   - **Pro Tip:** Using `CMD ["node", "dist/server.js"]` instead of `CMD ["npm", "start"]` runs `node` directly as PID 1 so `npm` doesn't swallow or delay `SIGTERM`.

---

## 6. Advanced Docker (Optimization, Security, Debugging, Compose, Cleanup)

### 1. Image Optimization Techniques

- **Multi-Stage Builds:** Already used here—`builder` installs TypeScript and compiles `dist/`, while `runner` starts from a clean base with only `dist/` and production `node_modules`.
- **Clean npm Cache:** Combining install and cache cleanup in one `RUN` layer shrinks the image further:
  ```dockerfile
  RUN npm ci --omit=dev && npm cache clean --force
  ```
- **Target Specific Stages:** During debugging, you can stop a build at an intermediate stage:
  ```bash
  docker build --target builder -t node-docker-guide:builder .
  ```
- **Avoid `latest` in Production:** Pin exact image versions (or digests) such as `node:22.14.0-alpine3.21` for repeatable builds.

### 2. Container Security Hardening

Apply defense-in-depth when running containers in production:

- **Non-Root User:** In the `Dockerfile`, copy files with `--chown=node:node` and add `USER node` so the process never runs as `root` inside the container.
- **Read-Only Root Filesystem:** Prevent runtime file tampering:
  ```bash
  docker run -d --name node-api \
    --read-only \
    --tmpfs /tmp \
    -p 3000:3000 \
    -e NODE_ENV=production \
    node-docker-guide:latest
  ```
- **Drop Linux Capabilities & Prevent Privilege Escalation:**
  ```bash
  docker run -d --name node-api \
    --cap-drop=ALL \
    --security-opt=no-new-privileges:true \
    -p 3000:3000 \
    -e NODE_ENV=production \
    node-docker-guide:latest
  ```
- **Resource Limits (Prevent noisy-neighbor / OOM issues):**
  ```bash
  docker run -d --name node-api \
    --memory="256m" \
    --cpus="0.5" \
    -p 3000:3000 \
    -e NODE_ENV=production \
    node-docker-guide:latest
  ```
- **Vulnerability Scanning:**
  ```bash
  docker scout quickview node-docker-guide:latest
  ```

### 3. Debugging & Inspection Commands

```bash
# View full container metadata (IP, env vars, mounts, state, mounts)
docker inspect node-api

# Monitor live CPU, memory, network I/O, and block I/O usage
docker stats

# View running processes inside the container
docker top node-api

# See files changed inside the container's writable layer
docker diff node-api

# Copy files between host and container
docker cp node-api:/app/package.json ./copied-package.json

# View real-time Docker daemon events (start, die, health_status, oom)
docker events
```

### 4. Declarative Setup with Docker Compose

Instead of typing long `docker run` commands, define everything in a `compose.yml` file:

```yaml
services:
  api:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: node-api
    ports:
      - '3000:3000'
    environment:
      NODE_ENV: production
      PORT: 3000
      LOG_LEVEL: info
    restart: unless-stopped
    read_only: true
    security_opt:
      - no-new-privileges:true
    deploy:
      resources:
        limits:
          cpus: '0.50'
          memory: 256M
```

Common Compose commands:

```bash
docker compose up -d --build     # Build image and start services in background
docker compose ps                # Check service status & health
docker compose logs -f api       # Follow service logs
docker compose exec api sh       # Shell into the running service
docker compose down              # Stop and remove containers & default network
docker compose down -v           # Also delete named volumes (careful!)
```

### 5. Multi-Architecture Builds (`buildx`) & Publishing

If developing on Apple Silicon (`arm64`) and deploying to cloud Linux servers (`amd64`):

```bash
# Build and push a multi-platform image to a registry
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t username/node-docker-guide:1.0.0 \
  --push .
```

### 6. Disk Usage & Cleanup

```bash
# Check how much disk space Docker is using
docker system df

# Remove all stopped containers
docker container prune

# Remove dangling (untagged) images
docker image prune

# Remove unused networks and build cache
docker network prune
docker builder prune

# Remove ALL unused containers, networks, and images (not used by any container)
docker system prune -a
```

---

## 7. Quick Command Cheat Sheet

| Task                       | Command                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| Build image                | `docker build -t node-docker-guide:latest .`                                                 |
| Run container (background) | `docker run -d --name node-api -p 3000:3000 -e NODE_ENV=production node-docker-guide:latest` |
| List running containers    | `docker ps`                                                                                  |
| List all containers        | `docker ps -a`                                                                               |
| Stream logs                | `docker logs -f node-api`                                                                    |
| Open shell in container    | `docker exec -it node-api sh`                                                                |
| Check health status        | `docker inspect --format='{{json .State.Health}}' node-api`                                  |
| Monitor CPU & memory       | `docker stats`                                                                               |
| Stop & remove container    | `docker rm -f node-api`                                                                      |
| Remove image               | `docker rmi node-docker-guide:latest`                                                        |
| Clean unused resources     | `docker system prune`                                                                        |
