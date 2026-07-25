# Online Judge Platform

A Dockerized online judge platform built with React, Node.js, Express, PostgreSQL, Redis, BullMQ, Prisma, and Docker-based code runners.

## Architecture

![Online Judge Platform architecture](docs/architecture.png)

## Run

Make sure Docker is running, then start the project with the observability profile and 3 worker containers:

```bash
docker compose --profile observability up --build --scale worker=3
```

Open the frontend:

```text
http://localhost:5173
```

API health check:

```bash
curl http://localhost:4000/health
```

RedisInsight:

```text
http://localhost:5540
```

## Stop

```bash
docker compose down
```

To stop and remove database/Redis volumes:

```bash
docker compose down -v
```

## Services

- `frontend`: React app on port `5173`
- `api`: Express API on port `4000`
- `worker`: Judges submitted code
- `postgres`: Database
- `redis`: Queue backend
- `redisinsight`: Redis dashboard, enabled by the observability profile
