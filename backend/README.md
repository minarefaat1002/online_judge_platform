# Online Judge Platform

Dockerized Node.js online judge platform using Express, PostgreSQL, Prisma, Redis, BullMQ, and Dockerode. The API never touches Docker or executes submitted code. The worker consumes BullMQ jobs and creates temporary sibling runner containers through the host Docker daemon.

## Services

- `api`: Express API on port `4000`
- `worker`: BullMQ consumer that judges submissions
- `postgres`: durable source of truth
- `redis`: BullMQ queue, retries, stalled-job recovery, and progress

Temporary submission containers are created dynamically by the worker and are not Compose services.

## Startup

```bash
npm install
npm run build:runners
docker compose up --build
```

If you run Compose from a different directory, set `SUBMISSION_HOST_ROOT` to the absolute path of `runtime/submissions` so the host Docker daemon can resolve runner bind mounts.

## Scripts

```bash
npm run compose:up
npm run compose:down
npm run compose:down:volumes
npm run prisma:migrate
npm run prisma:generate
npm run build:runners
```

## Observability

BullMQ queue inspection is available through Bull Board when explicitly enabled:

```env
ENABLE_QUEUE_DASHBOARD=true
```

Then start the API and open:

```text
http://localhost:4000/admin/queues
```

RedisInsight is available as an optional Compose profile:

```bash
docker compose --profile observability up
```

Then open:

```text
http://localhost:5540
```

Connect RedisInsight to:

```text
Host: redis
Port: 6379
```

Keep these dashboards disabled or privately protected outside development/staging because they expose queue and Redis internals.

## Environment

Copy `.env.example` to `.env` if you want to override defaults. The important worker-specific value is:

```env
SUBMISSION_HOST_ROOT=/absolute/host/path/to/runtime/submissions
```

The worker writes submission files under `SUBMISSION_CONTAINER_ROOT` inside its own container, but Docker bind mounts are resolved by the host daemon, so runner containers need the matching host path.

If a host port is already in use, override only the host-side port. Container-to-container URLs stay unchanged:

```env
REDIS_HOST_PORT=6380
POSTGRES_HOST_PORT=5433
```

## API

### Health

```bash
curl http://localhost:4000/health
```

### Create a problem

```bash
curl -X POST http://localhost:4000/problems \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "A + B",
    "statement": "Read two integers and print their sum.",
    "timeLimitMs": 2000,
    "memoryLimitMb": 256
  }'
```

### Add a hidden test case

```bash
curl -X POST http://localhost:4000/problems/PROBLEM_ID/test-cases \
  -H 'Content-Type: application/json' \
  -d '{
    "input": "2 3\n",
    "expectedOutput": "5\n",
    "isHidden": true,
    "order": 1
  }'
```

The input and expected output are stored in PostgreSQL with the test case metadata.

### Submit code

```bash
curl -X POST http://localhost:4000/submissions \
  -H 'Content-Type: application/json' \
  -d '{
    "problemId": "PROBLEM_ID",
    "language": "javascript",
    "sourceCode": "const fs = require(\"fs\"); const [a,b] = fs.readFileSync(0,\"utf8\").trim().split(/\\s+/).map(Number); console.log(a+b);"
  }'
```

Response:

```json
{
  "submissionId": "uuid",
  "status": "QUEUED"
}
```

### Fetch a submission

```bash
curl http://localhost:4000/submissions/SUBMISSION_ID
```

## Runner Security

The worker maps languages only to these predefined images:

- `cpp` -> `online-judge-cpp-runner`
- `python` -> `online-judge-python-runner`
- `javascript` -> `online-judge-javascript-runner`

Runner containers are created with networking disabled, `privileged: false`, all Linux capabilities dropped, a read-only root filesystem, a memory limit, one CPU, a PID limit, an execution timeout, an output-size limit, and automatic removal. The only bind mount is the individual submission directory.
