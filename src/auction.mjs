import { buildAuctionQueue, shuffle } from './catalogue.mjs';
import { initTrading } from './trading.mjs';

export const STARTING_PURSE_L = 12000; // ₹120 Cr
export const MAX_BID_L = 4000; // ₹40 Cr
export const MAX_SQUAD_SIZE = 25;
export const MIN_SQUAD_SIZE = 20;
export const GRACE_MS = 0;
export const GAP_MS = 1000;

export function standardIncrement(currentBidL) {
  if (currentBidL < 100) return 10; // ₹10 L below ₹1 Cr
  if (currentBidL <= 2000) return 25; // ₹25 L for ₹1–20 Cr
  return 50; // ₹50 L above ₹20 Cr
}

export function nextMinBid(auction) {
  const player = auction.queue[auction.index];
  if (!player) return 0;
  return auction.currentBidL === 0 ? player.basePriceL : auction.currentBidL + standardIncrement(auction.currentBidL);
}

export function formatLakhs(lakhs) {
  if (lakhs >= 100) {
    const cr = lakhs / 100;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(2).replace(/0$/, '')} Cr`;
  }
  return `₹${lakhs} L`;
}

export function initAuction(room, now, random = Math.random) {
  const queue = buildAuctionQueue(room.format, random);
  const teams = {};
  for (const member of room.members) {
    if (!member.spectator && member.team) {
      teams[member.team] = { name: member.team, purseL: STARTING_PURSE_L, squad: [] };
    }
  }
  room.teams = teams;
  room.phase = 'auction';
  room.auction = {
    queue,
    index: 0,
    status: 'bidding',
    currentBidL: 0,
    leadingTeam: null,
    leadingMemberId: null,
    bidCount: 0,
    timerSeconds: room.timer,
    pendingTimerSeconds: null,
    deadlineAt: now + room.timer * 1000,
    graceEndsAt: now + room.timer * 1000 + GRACE_MS,
    gapEndsAt: 0,
    pausedRemainingMs: 0,
    pausedFrom: null,
    unsold: [],
    sales: [],
    lastResult: null,
    unsoldRound: 0,
    nominations: [],
    activity: []
  };
}

function resolveCurrentPlayer(room, now) {
  const auction = room.auction;
  const player = auction.queue[auction.index];
  if (!player) return;

  if (auction.leadingTeam) {
    const teamState = room.teams[auction.leadingTeam];
    const priceL = auction.currentBidL;
    teamState.purseL -= priceL;
    const soldPlayer = { ...player, soldPriceL: priceL, soldTo: auction.leadingTeam };
    teamState.squad.push(soldPlayer);
    auction.sales.unshift({
      playerId: player.id,
      playerName: player.name,
      country: player.country,
      role: player.role,
      setNumber: player.setNumber,
      team: auction.leadingTeam,
      priceL,
      soldAt: now
    });
    auction.lastResult = { type: 'sold', playerName: player.name, team: auction.leadingTeam, priceL };
  } else {
    auction.unsold.push(player);
    auction.lastResult = { type: 'unsold', playerName: player.name, team: null, priceL: 0 };
  }

  auction.index += 1;
  if (auction.index >= auction.queue.length) {
    finishAuctionRound(room);
  } else {
    const sold = auction.lastResult?.type === 'sold';
    const animMs = !sold ? 0 : auction.lastResult.priceL > 2000 ? 1200 : 800;
    auction.status = 'gap';
    auction.gapEndsAt = now + animMs + GAP_MS;
    auction.currentBidL = 0;
    auction.leadingTeam = null;
    auction.leadingMemberId = null;
    auction.bidCount = 0;
  }
}

function finishAuctionRound(room) {
  const auction = room.auction;
  auction.currentBidL = 0;
  auction.leadingTeam = null;
  auction.leadingMemberId = null;
  auction.bidCount = 0;
  if (auction.unsoldRound < 2 && auction.unsold.length > 0) {
    room.phase = 'unsold';
    auction.status = 'nominating';
    auction.nominations = [];
  } else {
    room.phase = 'trading';
    auction.status = 'complete';
    initTrading(room);
  }
}

function startNextPlayer(room, now) {
  const auction = room.auction;
  if (auction.pendingTimerSeconds !== null) {
    auction.timerSeconds = auction.pendingTimerSeconds;
    auction.pendingTimerSeconds = null;
  }
  auction.status = 'bidding';
  auction.currentBidL = 0;
  auction.leadingTeam = null;
  auction.leadingMemberId = null;
  auction.bidCount = 0;
  auction.deadlineAt = now + auction.timerSeconds * 1000;
  auction.graceEndsAt = auction.deadlineAt + GRACE_MS;
}

export function tickAuction(room, now) {
  if (room.phase !== 'auction' || !room.auction) return false;
  const auction = room.auction;
  if (auction.status === 'bidding' && now >= auction.graceEndsAt) {
    resolveCurrentPlayer(room, now);
    return true;
  }
  if (auction.status === 'gap' && now >= auction.gapEndsAt) {
    startNextPlayer(room, now);
    return true;
  }
  return false;
}

export function placeBid(room, member, amountL, now) {
  if (room.phase !== 'auction' || !room.auction) throw new Error('Auction is not active.');
  const auction = room.auction;
  if (auction.status !== 'bidding') throw new Error('Bidding is not open right now.');
  if (now >= auction.deadlineAt) throw new Error('Bidding has closed for this player.');
  if (member.spectator || !member.team) throw new Error('Spectators cannot place bids.');

  const teamState = room.teams[member.team];
  if (!teamState) throw new Error('Team not found in this room.');
  if (teamState.squad.length >= MAX_SQUAD_SIZE) throw new Error('Your squad is already full (25 players).');
  if (auction.leadingTeam === member.team) throw new Error('Your team already holds the highest bid.');

  const bid = Number(amountL);
  if (!Number.isInteger(bid)) throw new Error('Invalid bid amount.');

  const minBid = nextMinBid(auction);
  const validAmounts = new Set([minBid, 500, 1000]);
  if (!validAmounts.has(bid) || bid < minBid) {
    throw new Error(`Bid must be at least ${formatLakhs(minBid)} using valid increments.`);
  }
  if (bid > MAX_BID_L) throw new Error(`Maximum bid is ${formatLakhs(MAX_BID_L)}.`);
  if (bid > teamState.purseL) throw new Error('Insufficient purse remaining for this bid.');

  if (auction.pendingTimerSeconds !== null) {
    auction.timerSeconds = auction.pendingTimerSeconds;
    auction.pendingTimerSeconds = null;
  }

  auction.currentBidL = bid;
  auction.leadingTeam = member.team;
  auction.leadingMemberId = member.id;
  auction.bidCount += 1;

  if (bid === MAX_BID_L) {
    resolveCurrentPlayer(room, now);
  } else {
    auction.deadlineAt = now + auction.timerSeconds * 1000;
    auction.graceEndsAt = auction.deadlineAt + GRACE_MS;
  }
  return room;
}

export function pauseAuction(room, now) {
  if (room.phase !== 'auction' || !room.auction) throw new Error('Auction is not active.');
  const auction = room.auction;
  if (auction.status !== 'bidding' && auction.status !== 'gap') throw new Error('Auction cannot be paused right now.');
  const target = auction.status === 'bidding' ? auction.graceEndsAt : auction.gapEndsAt;
  auction.pausedRemainingMs = Math.max(0, target - now);
  auction.pausedFrom = auction.status;
  auction.status = 'paused';
  return room;
}

export function resumeAuction(room, now) {
  if (room.phase !== 'auction' || !room.auction) throw new Error('Auction is not active.');
  const auction = room.auction;
  if (auction.status !== 'paused') throw new Error('Auction is not paused.');
  const remaining = auction.pausedRemainingMs;
  if (auction.pausedFrom === 'gap') {
    auction.status = 'gap';
    auction.gapEndsAt = now + remaining;
  } else {
    auction.status = 'bidding';
    auction.graceEndsAt = now + remaining;
    auction.deadlineAt = Math.max(now, auction.graceEndsAt - GRACE_MS);
  }
  auction.pausedRemainingMs = 0;
  auction.pausedFrom = null;
  return room;
}

export function endMainAuction(room) {
  if (room.phase !== 'auction' || !room.auction) throw new Error('Auction is not active.');
  const auction = room.auction;
  while (auction.index < auction.queue.length) {
    auction.unsold.push(auction.queue[auction.index]);
    auction.index += 1;
  }
  finishAuctionRound(room);
  return room;
}

export function resetTeamOnDeparture(room, teamName) {
  if (!room.auction || !room.teams?.[teamName]) return;
  const teamState = room.teams[teamName];
  for (const p of teamState.squad) {
    const clean = { ...p };
    delete clean.soldPriceL;
    delete clean.soldTo;
    if (!room.auction.unsold.some(u => u.id === clean.id)) {
      room.auction.unsold.push(clean);
    }
  }
  teamState.squad = [];
  teamState.purseL = STARTING_PURSE_L;
  room.auction.sales = room.auction.sales.filter(s => s.team !== teamName);
  if (room.auction.leadingTeam === teamName) {
    room.auction.leadingTeam = null;
    room.auction.leadingMemberId = null;
    room.auction.currentBidL = 0;
  }
}

export function correctSale(room, { playerId, newTeam, reason }, now) {
  if (!room.auction || !['auction', 'unsold', 'trading'].includes(room.phase)) {
    throw new Error('Sale corrections are not available in this phase.');
  }
  const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
  if (!trimmedReason || trimmedReason.length > 200) throw new Error('Enter a correction reason (1–200 characters).');

  const saleIdx = room.auction.sales.findIndex(s => s.playerId === playerId);
  if (saleIdx === -1) throw new Error('Sale record not found.');
  const sale = room.auction.sales[saleIdx];
  const oldTeamState = room.teams[sale.team];
  const playerIdx = oldTeamState.squad.findIndex(p => p.id === playerId);
  if (playerIdx === -1) throw new Error('Player not found in team squad.');
  const [player] = oldTeamState.squad.splice(playerIdx, 1);
  oldTeamState.purseL += sale.priceL;

  if (!newTeam) {
    const clean = { ...player };
    delete clean.soldPriceL;
    delete clean.soldTo;
    room.auction.unsold.push(clean);
    room.auction.sales.splice(saleIdx, 1);
    room.auction.activity.unshift({
      type: 'correction',
      playerName: sale.playerName,
      fromTeam: sale.team,
      toTeam: null,
      priceL: sale.priceL,
      reason: trimmedReason,
      at: now
    });
    return room;
  }

  if (newTeam === sale.team) throw new Error('Choose a different team or return the player to unsold.');
  const targetTeam = room.teams[newTeam];
  if (!targetTeam) throw new Error('Target team is not in this room.');
  if (targetTeam.squad.length >= MAX_SQUAD_SIZE) throw new Error(`${newTeam} already has 25 players.`);
  if (targetTeam.purseL < sale.priceL) throw new Error(`${newTeam} does not have enough purse (${formatLakhs(sale.priceL)}).`);

  targetTeam.purseL -= sale.priceL;
  targetTeam.squad.push({ ...player, soldTo: newTeam });
  const prevTeam = sale.team;
  sale.team = newTeam;
  room.auction.activity.unshift({
    type: 'correction',
    playerName: sale.playerName,
    fromTeam: prevTeam,
    toTeam: newTeam,
    priceL: sale.priceL,
    reason: trimmedReason,
    at: now
  });
  return room;
}

export function toggleUnsoldNomination(room, member, playerId) {
  if (room.phase !== 'unsold' || room.auction?.status !== 'nominating') {
    throw new Error('Unsold nominations are not open.');
  }
  if (member.spectator || !member.team) throw new Error('Spectators cannot nominate players.');
  const player = room.auction.unsold.find(p => p.id === playerId);
  if (!player) throw new Error('Player is not in the unsold pool.');

  const idx = room.auction.nominations.findIndex(n => n.playerId === playerId && n.team === member.team);
  if (idx >= 0) room.auction.nominations.splice(idx, 1);
  else room.auction.nominations.push({ playerId, team: member.team, playerName: player.name });
  return room;
}

export function startUnsoldRound(room, now, random = Math.random) {
  if (room.phase !== 'unsold' || room.auction?.status !== 'nominating') {
    throw new Error('Unsold round cannot be started right now.');
  }
  if (room.auction.unsoldRound >= 2) throw new Error('Maximum of 2 unsold rounds reached.');
  const uniqueIds = [...new Set(room.auction.nominations.map(n => n.playerId))];
  if (!uniqueIds.length) throw new Error('Nominate at least one unsold player to start.');

  const idSet = new Set(uniqueIds);
  const nominated = room.auction.unsold.filter(p => idSet.has(p.id));
  room.auction.unsold = room.auction.unsold.filter(p => !idSet.has(p.id));
  room.auction.queue = shuffle(nominated, random);
  room.auction.index = 0;
  room.auction.unsoldRound += 1;
  room.auction.nominations = [];
  room.auction.currentBidL = 0;
  room.auction.leadingTeam = null;
  room.auction.leadingMemberId = null;
  room.auction.bidCount = 0;
  room.auction.lastResult = null;
  room.auction.status = 'bidding';
  room.auction.deadlineAt = now + room.auction.timerSeconds * 1000;
  room.auction.graceEndsAt = room.auction.deadlineAt + GRACE_MS;
  room.phase = 'auction';
  return room;
}

export function skipUnsold(room) {
  if (room.phase !== 'unsold') throw new Error('Not in unsold phase.');
  room.phase = 'trading';
  room.auction.status = 'complete';
  initTrading(room);
  return room;
}

export function auctionView(room, now, isHost = true) {
  const teams = Object.values(room.teams || {}).map(t => ({
    name: t.name,
    purseL: t.purseL,
    squadCount: t.squad.length,
    squad: t.squad,
    disqualified: Boolean(t.disqualified)
  }));

  if (!room.auction) return { phase: room.phase || 'lobby', teams, auction: null };

  const a = room.auction;
  const currentPlayer = a.queue[a.index] ?? null;
  const minBidL = nextMinBid(a);
  return {
    phase: room.phase,
    teams,
    auction: {
      status: a.status,
      index: a.index,
      total: a.queue.length,
      unsoldRound: a.unsoldRound,
      currentPlayer,
      currentBidL: a.currentBidL,
      nextMinBidL: minBidL,
      leadingTeam: a.leadingTeam,
      leadingMemberName: a.leadingMemberId ? (room.members.find(m => m.id === a.leadingMemberId)?.name || a.leadingTeam) : null,
      bidCount: a.bidCount,
      timerSeconds: a.timerSeconds,
      pendingTimerSeconds: a.pendingTimerSeconds,
      deadlineAt: a.deadlineAt,
      graceEndsAt: a.graceEndsAt,
      gapEndsAt: a.gapEndsAt,
      pausedRemainingMs: a.pausedRemainingMs,
      pausedFrom: a.pausedFrom,
      unsoldCount: a.unsold.length,
      unsold: a.unsold,
      nominations: a.nominations,
      soldCount: a.sales.length,
      sales: a.sales,
      recentSales: a.sales.slice(0, 8),
      activity: isHost ? a.activity.slice(0, 20) : [],
      lastResult: a.lastResult,
      serverNow: now
    }
  };
}
