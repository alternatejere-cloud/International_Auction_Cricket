# International Cricket Auction

A zero-dependency Node.js (`>=20`) multiplayer cricket auction web application supporting **ODI** and **Test** formats (252 players each across 14 sets), live bidding with server-authoritative timers, unsold rounds, player trading with private/shared chat, and Playing XI selection.

## Local Development

```bash
node server.mjs
```

The server listens on `http://localhost:3000` (configurable via `PORT`).

## Running Tests

```bash
node --test
```

## Online Hosting

The server binds to `0.0.0.0` on `process.env.PORT || 3000`, exposes `GET /healthz` for platform health checks, and requires no external database or build step.

### Deploy with Docker

```bash
docker build -t international-cricket-auction .
docker run -p 3000:3000 international-cricket-auction
```

### Deploy on PaaS (Render, Railway, Fly.io, Cloud Run)

- **Start command**: `node server.mjs`
- **Health check path**: `/healthz`
- **Runtime**: Node.js `>=20` (or the included `Dockerfile`)
- **Note**: Room state is stored in memory, so run a single instance (sticky/single-replica) for live multiplayer rooms.
