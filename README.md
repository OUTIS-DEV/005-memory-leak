# CompileFox — Memory Leak

The notifications API behind the team inbox answers correctly, but its memory keeps climbing with every request and only drops when the process is restarted. Find out what the process is holding on to and stop it, without changing what the API returns.

This project is intentionally broken. Everything you need is on your machine: no database, no external services.

## Requirements

- Node.js 20.12+ (22 recommended)
- npm

## Start locally

From this project root:

```bash
npm ci
cp .env.example .env
npm run api
```

The API listens on `127.0.0.1:3005`. It serves eight seeded users (`u001`–`u008`), each with 40 deterministic notifications.

Try it:

```bash
curl "http://127.0.0.1:3005/api/users/u001/notifications?limit=5"
curl "http://127.0.0.1:3005/api/users/u001/notifications/unread-count"
curl "http://127.0.0.1:3005/api/diagnostics"
```

## Incident

On-call reports that the notifications service is restarted every night because its memory use only ever goes up. The responses look right and nothing fails, but the service never gives memory back.

Reproduce it with the API running in one terminal and, in a second terminal:

```bash
npm run load          # 2,000 requests; pass a number for more: npm run load -- 5000
```

The script prints `heapUsed` and `rss` from `/api/diagnostics` every 250 requests. Watch those numbers, and watch the API terminal for warnings from Node.

Useful tools:

- `node --inspect` (run `npx tsx --inspect src/server.ts`) and the Memory tab in Chrome DevTools: take a heap snapshot, send traffic, take another, and compare. Look at what the new objects are retained by.
- `node --trace-warnings` shows the stack trace behind a Node process warning.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/users/:userId/notifications` | `limit` (1–50, default 20), `unreadOnly=true` |
| GET | `/api/users/:userId/notifications/unread-count` | |
| POST | `/api/users/:userId/notifications/:id/read` | marks one as read |
| POST | `/api/notifications` | `{ userId, category, title, body, link? }` publishes a notification |
| GET | `/api/diagnostics` | uptime, requests served, memory |

Feeds are newest first, hide the user's muted categories, and include a notification published while the feed is being built. Keep all of that working.

## Tests

```bash
npm test
```

The API contract tests should pass on the starter. The process-health tests are expected to fail until the leak is fixed: they send a few thousand requests and check that the number of event listeners and the heap retained after garbage collection stay flat. `npm test` runs Node with `--expose-gc` for you.

## Project map

- `src/notifications/` — routes, feed building and formatting
- `src/events/` — the process-wide notification event bus
- `src/data/` — in-memory store and deterministic seed data
- `src/audit.ts` — audit trail of published notifications
- `src/diagnostics/` — process health endpoint
- `scripts/load-test.ts` — traffic replay used to reproduce the incident
- `tests/` — public API and process-health contracts

## Hints

1. Read Node's warning in the API terminal carefully. Which object does it name, and which event?
2. Count the listeners on that object before and after a few requests. What adds one each time?
3. Something registered for the length of a request is never unregistered, and it keeps that request's data alive.
