import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAuctionQueue, loadCatalogue } from '../src/catalogue.mjs';
import { standardIncrement, STARTING_PURSE_L, MAX_BID_L, GRACE_MS, GAP_MS } from '../src/auction.mjs';
import { RoomStore, TEAMS } from '../src/rooms.mjs';
import { createServer } from '../server.mjs';

test('catalogue loads 252 ODI and 252 Test players across 14 ordered sets', () => {
  for (const format of ['ODI', 'Test']) {
    const players = loadCatalogue(format);
    assert.equal(players.length, 252);
    for (const p of players) {
      assert.ok(['1–2', '3–4', '5–8', '9–11'].includes(p.battingPosRange), `Missing battingPosRange for ${p.name}`);
    }
    const queue = buildAuctionQueue(format, () => 0.5);
    assert.equal(queue.length, 252);
    for (let i = 1; i < queue.length; i++) {
      assert.ok(queue[i].setNumber >= queue[i - 1].setNumber, `${format} sets out of order`);
    }
    assert.equal(queue[0].setNumber, 1);
    assert.equal(queue[queue.length - 1].setNumber, 14);
  }
});

test('standardIncrement follows ₹10L / ₹25L / ₹50L tiers', () => {
  assert.equal(standardIncrement(50), 10);
  assert.equal(standardIncrement(90), 10);
  assert.equal(standardIncrement(100), 25);
  assert.equal(standardIncrement(2000), 25);
  assert.equal(standardIncrement(2025), 50);
});

test('bidding, grace period, 1s gap, pause/resume, and ₹40 Cr instant close', () => {
  let clock = 10000;
  const store = new RoomStore({ now: () => clock });
  const host = store.create({ name: 'Alice', team: 'India', format: 'ODI', timer: 5 });
  const guest = store.join(host.room.code, { name: 'Bob', team: 'Australia' });

  assert.throws(() => store.startAuction(host.room.code, host.token), /ready/);
  store.ready(host.room.code, host.token, true);
  store.ready(host.room.code, guest.token, true);

  assert.throws(() => store.startAuction(host.room.code, guest.token), /host/);
  const room = store.startAuction(host.room.code, host.token, () => 0.5);
  assert.equal(room.phase, 'auction');
  assert.equal(room.teams.India.purseL, STARTING_PURSE_L);

  const firstPlayer = room.auction.queue[0];
  store.bid(room.code, host.token, firstPlayer.basePriceL);
  assert.equal(room.auction.leadingTeam, 'India');
  assert.throws(() => store.bid(room.code, host.token, firstPlayer.basePriceL + 25), /highest bid/);

  // Bid at 1s remaining (4.5s into 5s timer) is accepted and resets timer
  clock += 4500;
  assert.equal(store.tickRoom(room), false);
  store.bid(room.code, guest.token, firstPlayer.basePriceL + 25);
  assert.equal(room.auction.leadingTeam, 'Australia');

  // Pause and resume preserves remaining time
  clock += 2000;
  store.pauseAuction(room.code, host.token);
  assert.equal(room.auction.status, 'paused');
  clock += 10000;
  assert.equal(store.tickRoom(room), false);
  store.resumeAuction(room.code, host.token);
  assert.equal(room.auction.status, 'bidding');

  // Timer reaches 0 (no grace period) -> bids rejected and player resolves
  clock += 3000;
  assert.throws(() => store.bid(room.code, host.token, firstPlayer.basePriceL + 50), /closed/);
  assert.equal(store.tickRoom(room), true);
  assert.equal(room.auction.status, 'gap');
  assert.equal(room.teams.Australia.squad.length, 1);
  assert.equal(room.teams.Australia.purseL, STARTING_PURSE_L - (firstPlayer.basePriceL + 25));

  clock += 800 + GAP_MS;
  assert.equal(store.tickRoom(room), true);
  assert.equal(room.auction.status, 'bidding');
  assert.equal(room.auction.index, 1);

  // Quick bid to ₹5 Cr, then ₹10 Cr; once >= ₹5 Cr, ₹5 Cr quick bid is rejected
  store.bid(room.code, host.token, 200);
  store.bid(room.code, guest.token, 225);
  store.bid(room.code, host.token, 500);
  assert.equal(room.auction.currentBidL, 500);
  assert.equal(store.view(room).auction.leadingMemberName, 'Alice');
  assert.throws(() => store.bid(room.code, guest.token, 500), /at least/);
  store.bid(room.code, guest.token, 525);
  store.bid(room.code, host.token, 1000);
  assert.equal(room.auction.currentBidL, 1000);
  assert.throws(() => store.bid(room.code, guest.token, 1000), /at least/);
  room.auction.currentBidL = 3950;
  store.bid(room.code, guest.token, MAX_BID_L);
  assert.equal(room.auction.status, 'gap');
  assert.equal(room.teams.Australia.squad.length, 2);

  // End main auction early moves remaining to unsold
  store.endAuction(room.code, host.token);
  assert.equal(room.phase, 'unsold');
  assert.equal(room.auction.unsold.length, 250);
});

test('sale correction, departure reset, and up to 2 unsold rounds', () => {
  let clock = 10000;
  const store = new RoomStore({ now: () => clock });
  const host = store.create({ name: 'Alice', team: 'India', format: 'ODI', timer: 5 });
  const bob = store.join(host.room.code, { name: 'Bob', team: 'Australia' });
  const carol = store.join(host.room.code, { name: 'Carol', team: 'England' });
  store.ready(host.room.code, host.token, true);
  store.ready(host.room.code, bob.token, true);
  store.ready(host.room.code, carol.token, true);

  const room = store.startAuction(host.room.code, host.token, () => 0.5);
  const p0 = room.auction.queue[0];
  store.bid(room.code, bob.token, p0.basePriceL);
  clock += 5000 + GRACE_MS;
  store.tickRoom(room);
  assert.equal(room.teams.Australia.squad.length, 1);

  // Host corrects sale from Australia to England
  store.correctSale(room.code, host.token, { playerId: p0.id, newTeam: 'England', reason: 'Misclick correction' });
  assert.equal(room.teams.Australia.squad.length, 0);
  assert.equal(room.teams.Australia.purseL, STARTING_PURSE_L);
  assert.equal(room.teams.England.squad.length, 1);
  assert.equal(room.teams.England.purseL, STARTING_PURSE_L - p0.basePriceL);
  assert.equal(room.auction.activity.length, 1);

  // Host removes Carol -> England resets and player returns to unsold
  store.removeMember(room.code, host.token, carol.memberId);
  assert.equal(room.teams.England.squad.length, 0);
  assert.equal(room.teams.England.purseL, STARTING_PURSE_L);
  assert.ok(room.auction.unsold.some(u => u.id === p0.id));

  // End main auction -> enters unsold phase
  store.endAuction(room.code, host.token);
  assert.equal(room.phase, 'unsold');

  // Both teams nominate same player -> deduplicated for Round 1
  const target = room.auction.unsold[0];
  store.nominateUnsold(room.code, host.token, target.id);
  store.nominateUnsold(room.code, bob.token, target.id);
  store.startUnsoldRound(room.code, host.token, () => 0.5);
  assert.equal(room.phase, 'auction');
  assert.equal(room.auction.unsoldRound, 1);
  assert.equal(room.auction.queue.length, 1);

  // End Round 1 -> back to unsold for Round 2
  store.endAuction(room.code, host.token);
  assert.equal(room.phase, 'unsold');

  // Round 2
  const target2 = room.auction.unsold[0];
  store.nominateUnsold(room.code, host.token, target2.id);
  store.startUnsoldRound(room.code, host.token, () => 0.5);
  assert.equal(room.auction.unsoldRound, 2);

  // End Round 2 -> transitions to trading (no 3rd unsold round)
  store.endAuction(room.code, host.token);
  assert.equal(room.phase, 'trading');
});

test('trading, private chat privacy, free agents, main chat cap, and closeTrading', () => {
  let clock = 10000;
  const store = new RoomStore({ now: () => clock });
  const alice = store.create({ name: 'Alice', team: 'India', format: 'ODI', timer: 5 });
  const bob = store.join(alice.room.code, { name: 'Bob', team: 'Australia' });
  const carol = store.join(alice.room.code, { name: 'Carol', team: 'England' });
  const spec = store.join(alice.room.code, { name: 'Dan', spectator: true });
  store.ready(alice.room.code, alice.token, true);
  store.ready(alice.room.code, bob.token, true);
  store.ready(alice.room.code, carol.token, true);

  const room = store.startAuction(alice.room.code, alice.token, () => 0.5);
  // Sell player 0 to India, player 1 to Australia
  store.bid(room.code, alice.token, room.auction.queue[0].basePriceL);
  clock += 5000 + GRACE_MS; store.tickRoom(room);
  clock += 800 + GAP_MS; store.tickRoom(room);
  store.bid(room.code, bob.token, room.auction.queue[1].basePriceL);
  clock += 5000 + GRACE_MS; store.tickRoom(room);
  store.endAuction(room.code, alice.token);
  store.skipUnsold(room.code, alice.token);
  assert.equal(room.phase, 'trading');

  // Shared chat: max 160 chars & keeps latest 50
  assert.throws(() => store.sendChat(room.code, spec.token, 'x'.repeat(161)), /160/);
  for (let i = 0; i < 55; i++) store.sendChat(room.code, spec.token, `msg ${i}`);
  assert.equal(room.chat.length, 50);
  assert.equal(room.chat[0].text, 'msg 5');

  // Private chat is visible only to the two teams
  store.sendPrivateChat(room.code, alice.token, 'Australia', 'Swap?');
  assert.equal(store.view(room, alice.token).trading.privateChats.Australia.length, 1);
  assert.equal(store.view(room, bob.token).trading.privateChats.India.length, 1);
  assert.equal(store.view(room, carol.token).trading.privateChats.India, undefined);
  assert.deepEqual(store.view(room, spec.token).trading.privateChats, {});

  // Propose & dual-confirm trade
  const pInd = room.teams.India.squad[0];
  const pAus = room.teams.Australia.squad[0];
  store.proposeTrade(room.code, alice.token, { targetTeam: 'Australia', giveIds: [pInd.id], receiveIds: [pAus.id] });
  store.confirmTrade(room.code, alice.token, 'Australia');
  assert.equal(room.teams.India.squad[0].id, pInd.id); // Not swapped yet
  store.confirmTrade(room.code, bob.token, 'India');
  assert.equal(room.teams.India.squad[0].id, pAus.id);
  assert.equal(room.teams.Australia.squad[0].id, pInd.id);
  assert.ok(room.chat.at(-1).text.includes('Trade completed'));

  // Free agent pool starts empty (no unsold players); only released players enter it
  assert.equal(room.trading.freeAgents.length, 0);
  store.releasePlayer(room.code, alice.token, pAus.id);
  assert.equal(room.teams.India.squad.length, 0);
  assert.equal(room.trading.freeAgents.length, 1);
  store.claimFreeAgent(room.code, carol.token, pAus.id);
  assert.equal(room.teams.England.squad.length, 1);
  assert.equal(room.trading.freeAgents.length, 0);

  // Close trading disqualifies teams with < 20 players
  store.closeTrading(room.code, alice.token);
  assert.equal(room.phase, 'complete'); // All <20 players -> all disqualified -> locked
  assert.equal(room.teams.India.disqualified, true);
});

test('Playing XI validation, privacy, and synchronized reveal', () => {
  const store = new RoomStore();
  const alice = store.create({ name: 'Alice', team: 'India', format: 'ODI', timer: 5 });
  const bob = store.join(alice.room.code, { name: 'Bob', team: 'Australia' });
  const carol = store.join(alice.room.code, { name: 'Carol', team: 'England' });
  store.ready(alice.room.code, alice.token, true);
  store.ready(alice.room.code, bob.token, true);
  store.ready(alice.room.code, carol.token, true);

  const room = store.startAuction(alice.room.code, alice.token, () => 0.5);
  // Populate 20-player squads for India and Australia; leave England at 0 (disqualified)
  const makeSquad = (prefix) => {
    const squad = [];
    squad.push({ id: `${prefix}-wk`, name: `${prefix} WK`, role: 'Wicketkeeper' });
    for (let i = 0; i < 4; i++) squad.push({ id: `${prefix}-bw${i}`, name: `${prefix} Bowler ${i}`, role: 'Bowler' });
    squad.push({ id: `${prefix}-ar0`, name: `${prefix} AR`, role: 'All-rounder' });
    for (let i = 0; i < 14; i++) squad.push({ id: `${prefix}-bt${i}`, name: `${prefix} Bat ${i}`, role: 'Batsman' });
    return squad;
  };
  room.teams.India.squad = makeSquad('ind');
  room.teams.Australia.squad = makeSquad('aus');

  store.endAuction(room.code, alice.token);
  store.skipUnsold(room.code, alice.token);
  store.closeTrading(room.code, alice.token);
  assert.equal(room.phase, 'xi');
  assert.equal(room.teams.England.disqualified, true);

  // Disqualified team cannot submit
  assert.throws(() => store.submitXI(room.code, carol.token, { playerIds: [], captainId: 'a', viceCaptainId: 'b' }), /disqualified/);

  // Validation: missing WK or insufficient bowlers or same C/VC
  const indIds = room.teams.India.squad.map(p => p.id);
  assert.throws(() => store.submitXI(room.code, alice.token, { playerIds: indIds.slice(1, 12), captainId: indIds[1], viceCaptainId: indIds[2] }), /wicketkeeper/);
  assert.throws(() => store.submitXI(room.code, alice.token, { playerIds: [indIds[0], ...indIds.slice(6, 16)], captainId: indIds[0], viceCaptainId: indIds[6] }), /bowling/);
  assert.throws(() => store.submitXI(room.code, alice.token, { playerIds: indIds.slice(0, 11), captainId: indIds[0], viceCaptainId: indIds[0] }), /different/);

  // Valid submission by India stays private until Australia submits
  store.submitXI(room.code, alice.token, { playerIds: indIds.slice(0, 11), captainId: indIds[0], viceCaptainId: indIds[1] });
  assert.equal(room.phase, 'xi');
  assert.equal(store.view(room, bob.token).xi.revealed, null);
  assert.equal(store.view(room, alice.token).xi.mySubmission.team, 'India');

  // Australia submits -> locks & reveals all together
  const ausIds = room.teams.Australia.squad.map(p => p.id);
  store.submitXI(room.code, bob.token, { playerIds: ausIds.slice(0, 11), captainId: ausIds[0], viceCaptainId: ausIds[1] });
  assert.equal(room.phase, 'complete');
  const revealed = store.view(room, carol.token).xi.revealed;
  assert.equal(revealed.length, 3);
  assert.equal(revealed.find(r => r.team === 'India').status, 'Submitted');
  assert.equal(revealed.find(r => r.team === 'England').status, 'Disqualified');
});

test('HTTP server handles create, join, ready, start, bid, and end', async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const post = async (p, body) => {
    const r = await fetch(base + p, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return { status: r.status, data: await r.json() };
  };

  try {
    const c = await post('/rooms', { name: 'Host', team: 'India', format: 'Test', timer: 5 });
    assert.equal(c.status, 201);
    const code = c.data.room.code;
    const j = await post(`/rooms/${code}/join`, { name: 'Guest', team: 'England' });
    assert.equal(j.status, 200);
    await post(`/rooms/${code}/ready`, { token: c.data.token, ready: true });
    await post(`/rooms/${code}/ready`, { token: j.data.token, ready: true });

    const s = await post(`/rooms/${code}/auction/start`, { token: c.data.token });
    assert.equal(s.status, 200);
    assert.equal(s.data.room.phase, 'auction');

    const minBid = s.data.room.auction.nextMinBidL;
    const b = await post(`/rooms/${code}/auction/bid`, { token: c.data.token, amountL: minBid });
    assert.equal(b.status, 200);
    assert.equal(b.data.room.auction.leadingTeam, 'India');

    const e = await post(`/rooms/${code}/auction/end`, { token: c.data.token });
    assert.equal(e.status, 200);
    assert.equal(e.data.room.phase, 'unsold');

    const sk = await post(`/rooms/${code}/unsold/skip`, { token: c.data.token });
    assert.equal(sk.status, 200);
    assert.equal(sk.data.room.phase, 'trading');

    const cat = await fetch(base + '/catalogue/ODI').then(r => r.json());
    assert.equal(cat.players.length, 252);

    const hz = await fetch(`http://127.0.0.1:${port}/healthz`);
    assert.equal(hz.status, 200);
    const hzData = await hz.json();
    assert.equal(hzData.ok, true);
    assert.equal(hzData.rooms, 1);

    const logoRes = await fetch(`http://127.0.0.1:${port}/logo.jpg`);
    assert.equal(logoRes.status, 200);
    assert.equal(logoRes.headers.get('content-type'), 'image/jpeg');

    // Spectator can join after auction starts and chat
    const specJoin = await post(`/rooms/${code}/join`, { name: 'Watcher', spectator: true });
    assert.equal(specJoin.status, 200);

    // SSE stream delivers initial state and live chat updates
    const ac = new AbortController();
    const sseRes = await fetch(`${base}/rooms/${code}/events?token=${c.data.token}`, { signal: ac.signal });
    assert.equal(sseRes.status, 200);
    const reader = sseRes.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    const readUntil = async (needle) => {
      while (!buf.includes(needle)) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
      }
      assert.ok(buf.includes(needle), `Expected SSE stream to include ${needle}`);
    };
    await readUntil(`"code":"${code}"`);
    await post(`/rooms/${code}/chat`, { token: j.data.token, text: 'Hello SSE!' });
    await readUntil('Hello SSE!');
    await reader.cancel();
    ac.abort();
  } finally {
    server.close();
    server.closeAllConnections?.();
  }
});

test('supports 20 simultaneous rooms with 8 bidding members each', () => {
  const store = new RoomStore();
  const rooms = [];
  for (let r = 0; r < 20; r++) {
    const host = store.create({ name: `Host${r}`, team: TEAMS[0], format: r % 2 === 0 ? 'ODI' : 'Test', timer: 5 });
    store.ready(host.room.code, host.token, true);
    const tokens = [host.token];
    for (let t = 1; t < 8; t++) {
      const m = store.join(host.room.code, { name: `User${r}-${t}`, team: TEAMS[t] });
      store.ready(host.room.code, m.token, true);
      tokens.push(m.token);
    }
    store.startAuction(host.room.code, host.token, () => 0.5);
    const minBid = host.room.auction.queue[0].basePriceL;
    store.bid(host.room.code, tokens[1], minBid);
    rooms.push({ code: host.room.code, tokens });
  }
  assert.equal(store.rooms.size, 20);
  for (const { code } of rooms) {
    const room = store.get(code);
    assert.equal(room.members.length, 8);
    assert.equal(room.auction.leadingTeam, TEAMS[1]);
  }
});

test('host can create a room as a spectator with full host controls', () => {
  const store = new RoomStore();
  const host = store.create({ name: 'Umpire', spectator: true, format: 'ODI', timer: 5 });
  const a = store.join(host.room.code, { name: 'Alice', team: 'India' });
  store.ready(host.room.code, a.token, true);
  // Only 1 bidder -> cannot start yet (spectator host does not count toward 2-bidder minimum)
  assert.equal(store.view(host.room).canStart, false);

  const b = store.join(host.room.code, { name: 'Bob', team: 'Australia' });
  store.ready(host.room.code, b.token, true);
  assert.equal(store.view(host.room).canStart, true);

  const room = store.startAuction(host.room.code, host.token, () => 0.5);
  assert.equal(Object.keys(room.teams).length, 2);
  assert.throws(() => store.bid(room.code, host.token, room.auction.queue[0].basePriceL), /Spectators/);

  store.pauseAuction(room.code, host.token);
  assert.equal(room.auction.status, 'paused');
  store.resumeAuction(room.code, host.token);
  assert.equal(room.auction.status, 'bidding');
  store.endAuction(room.code, host.token);
  store.skipUnsold(room.code, host.token);
  assert.equal(room.phase, 'trading');
});
