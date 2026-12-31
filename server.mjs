import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { RoomStore, TEAMS, TIMERS } from './src/rooms.mjs';
import { loadCatalogue } from './src/catalogue.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/logo.jpg', ['logo.jpg', 'image/jpeg']],
  ['/hero.jpg', ['hero.jpg', 'image/jpeg']],
  ['/bg.jpg', ['bg.jpg', 'image/jpeg']],
  ['/header.jpg', ['header.jpg', 'image/jpeg']],
  ['/watermark-odi.jpg', ['watermark-odi.jpg', 'image/jpeg']],
  ['/watermark-test.jpg', ['watermark-test.jpg', 'image/jpeg']],
  ['/logos/india.png', ['logos/india.png', 'image/png']],
  ['/logos/australia.png', ['logos/australia.png', 'image/png']],
  ['/logos/south-africa.png', ['logos/south-africa.png', 'image/png']],
  ['/logos/england.png', ['logos/england.png', 'image/png']],
  ['/logos/new-zealand.png', ['logos/new-zealand.png', 'image/png']],
  ['/logos/pakistan.png', ['logos/pakistan.png', 'image/png']],
  ['/logos/sri-lanka.png', ['logos/sri-lanka.png', 'image/png']],
  ['/logos/west-indies.png', ['logos/west-indies.png', 'image/png']]
]);

export function createServer(store = new RoomStore()) {
  const subscribers = new Map();
  const publish = room => {
    for (const sub of subscribers.get(room.code) ?? []) {
      sub.res.write(`data: ${JSON.stringify(store.view(room, sub.token))}\n\n`);
    }
  };
  const json = (res, status, value) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(JSON.stringify(value));
  };
  const body = async req => {
    let text = '';
    for await (const chunk of req) {
      text += chunk;
      if (text.length > 8192) throw new Error('Request is too large.');
    }
    try { return JSON.parse(text || '{}'); } catch { throw new Error('Invalid request.'); }
  };
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const route = url.pathname;
      if (req.method === 'GET' && route === '/healthz') {
        return json(res, 200, { ok: true, rooms: store.rooms.size, uptime: Math.round(process.uptime()) });
      }
      if (req.method === 'GET' && assets.has(route)) {
        const [file, type] = assets.get(route);
        const content = await readFile(path.join(root, 'public', file));
        res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
        res.end(content);
        return;
      }
      if (req.method === 'GET' && route === '/api/options') return json(res, 200, { teams: TEAMS, timers: TIMERS });
      const catMatch = route.match(/^\/api\/catalogue\/(ODI|Test)$/);
      if (req.method === 'GET' && catMatch) return json(res, 200, { players: loadCatalogue(catMatch[1]) });
      const match = route.match(/^\/api\/rooms\/([A-Z0-9]{6})(?:\/(join|resume|ready|leave|events|chat|members\/remove|auction\/(?:start|bid|pause|resume|timer|end|correct)|unsold\/(?:nominate|start|skip)|trading\/(?:chat|propose|confirm|claim|release|close)|xi\/(?:submit|close)))?$/i);
      if (req.method === 'GET' && match) {
        const room = store.get(match[1]);
        if (!match[2]) return json(res, 200, store.view(room));
        if (match[2] === 'events') {
          const token = url.searchParams.get('token') || null;
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' });
          res.write(`data: ${JSON.stringify(store.view(room, token))}\n\n`);
          if (!subscribers.has(room.code)) subscribers.set(room.code, new Set());
          const sub = { res, token };
          subscribers.get(room.code).add(sub);
          const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 20000);
          req.on('close', () => {
            clearInterval(heartbeat);
            const set = subscribers.get(room.code);
            set?.delete(sub);
            if (!set?.size) subscribers.delete(room.code);
          });
          return;
        }
      }
      if (req.method === 'POST' && route === '/api/rooms') {
        const result = store.create(await body(req));
        return json(res, 201, { room: store.view(result.room, result.token), memberId: result.memberId, token: result.token });
      }
      if (req.method === 'POST' && match?.[2]) {
        const data = await body(req);
        const [, code, action] = match;
        if (action === 'join' || action === 'resume') {
          const result = action === 'join' ? store.join(code, data) : store.resume(code, data.token);
          publish(result.room);
          return json(res, 200, { room: store.view(result.room, result.token), memberId: result.memberId, token: result.token });
        }
        if (action === 'ready' || action === 'leave') {
          const room = action === 'ready' ? store.ready(code, data.token, data.ready) : store.leave(code, data.token);
          publish(room);
          return json(res, 200, { room: store.view(room, data.token) });
        }
        if (action === 'chat') {
          const room = store.sendChat(code, data.token, data.text);
          publish(room);
          return json(res, 200, { room: store.view(room, data.token) });
        }
        if (action === 'members/remove') {
          const room = store.removeMember(code, data.token, data.memberId);
          publish(room);
          return json(res, 200, { room: store.view(room, data.token) });
        }
        if (action.startsWith('auction/')) {
          const sub = action.slice('auction/'.length);
          let room;
          if (sub === 'start') room = store.startAuction(code, data.token);
          else if (sub === 'bid') room = store.bid(code, data.token, data.amountL);
          else if (sub === 'pause') room = store.pauseAuction(code, data.token);
          else if (sub === 'resume') room = store.resumeAuction(code, data.token);
          else if (sub === 'timer') room = store.setTimer(code, data.token, data.timer);
          else if (sub === 'end') room = store.endAuction(code, data.token);
          else if (sub === 'correct') room = store.correctSale(code, data.token, data);
          publish(room);
          return json(res, 200, { room: store.view(room, data.token) });
        }
        if (action.startsWith('unsold/')) {
          const sub = action.slice('unsold/'.length);
          let room;
          if (sub === 'nominate') room = store.nominateUnsold(code, data.token, data.playerId);
          else if (sub === 'start') room = store.startUnsoldRound(code, data.token);
          else if (sub === 'skip') room = store.skipUnsold(code, data.token);
          publish(room);
          return json(res, 200, { room: store.view(room, data.token) });
        }
        if (action.startsWith('trading/')) {
          const sub = action.slice('trading/'.length);
          let room;
          if (sub === 'chat') room = store.sendPrivateChat(code, data.token, data.targetTeam, data.text);
          else if (sub === 'propose') room = store.proposeTrade(code, data.token, data);
          else if (sub === 'confirm') room = store.confirmTrade(code, data.token, data.targetTeam);
          else if (sub === 'claim') room = store.claimFreeAgent(code, data.token, data.playerId);
          else if (sub === 'release') room = store.releasePlayer(code, data.token, data.playerId);
          else if (sub === 'close') room = store.closeTrading(code, data.token);
          publish(room);
          return json(res, 200, { room: store.view(room, data.token) });
        }
        if (action.startsWith('xi/')) {
          const sub = action.slice('xi/'.length);
          const room = sub === 'submit' ? store.submitXI(code, data.token, data) : store.closeXI(code, data.token);
          publish(room);
          return json(res, 200, { room: store.view(room, data.token) });
        }
      }
      json(res, 404, { error: 'Page not found.' });
    } catch (error) {
      json(res, 400, { error: error.message });
    }
  });
  const ticker = setInterval(() => {
    for (const room of store.rooms.values()) {
      if (room.phase === 'auction' && store.tickRoom(room)) publish(room);
    }
  }, 100);
  ticker.unref();
  const cleanup = setInterval(() => store.prune(), 60000);
  cleanup.unref();
  server.on('close', () => { clearInterval(ticker); clearInterval(cleanup); });
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const server = createServer().listen(port, '0.0.0.0', () => console.log(`International Cricket Auction running at http://localhost:${port}`));
  const shutdown = () => {
    server.close(() => process.exit(0));
    server.closeAllConnections?.();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
