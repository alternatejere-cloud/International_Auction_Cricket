import { randomUUID } from 'node:crypto';
import { MAX_SQUAD_SIZE, MIN_SQUAD_SIZE } from './auction.mjs';
import { initXI } from './xi.mjs';

export const MAX_CHAT_MESSAGES = 50;
export const MAX_CHAT_LENGTH = 160;

export function pairKey(team1, team2) {
  return [team1, team2].sort().join('::');
}

export function initChat(room) {
  if (!room.chat) room.chat = [];
}

function pushChat(room, entry) {
  initChat(room);
  room.chat.push(entry);
  if (room.chat.length > MAX_CHAT_MESSAGES) {
    room.chat = room.chat.slice(-MAX_CHAT_MESSAGES);
  }
}

export function postMainChat(room, member, text, now) {
  const msg = typeof text === 'string' ? text.trim() : '';
  if (!msg || msg.length > MAX_CHAT_LENGTH) throw new Error(`Message must be 1–${MAX_CHAT_LENGTH} characters.`);
  pushChat(room, {
    id: randomUUID(),
    type: 'user',
    senderId: member.id,
    senderName: member.name,
    team: member.team || 'Spectator',
    text: msg,
    at: now
  });
  return room;
}

export function postSystemChat(room, text, now) {
  pushChat(room, {
    id: randomUUID(),
    type: 'system',
    senderId: null,
    senderName: 'System',
    team: null,
    text,
    at: now
  });
}

export function initTrading(room) {
  if (room.trading) return;
  room.trading = {
    freeAgents: [],
    proposals: new Map(),
    privateChats: new Map(),
    history: []
  };
}

export function postPrivateChat(room, member, targetTeam, text, now) {
  if (room.phase !== 'trading' || !room.trading) throw new Error('Private trade chat is only available during trading.');
  if (member.spectator || !member.team) throw new Error('Spectators cannot use private trade chat.');
  if (!room.teams?.[targetTeam] || targetTeam === member.team) throw new Error('Choose another participating team.');
  const msg = typeof text === 'string' ? text.trim() : '';
  if (!msg || msg.length > MAX_CHAT_LENGTH) throw new Error(`Message must be 1–${MAX_CHAT_LENGTH} characters.`);

  const key = pairKey(member.team, targetTeam);
  if (!room.trading.privateChats.has(key)) room.trading.privateChats.set(key, []);
  const list = room.trading.privateChats.get(key);
  list.push({
    id: randomUUID(),
    senderId: member.id,
    senderName: member.name,
    team: member.team,
    text: msg,
    at: now
  });
  if (list.length > MAX_CHAT_MESSAGES) room.trading.privateChats.set(key, list.slice(-MAX_CHAT_MESSAGES));
  return room;
}

export function proposeTrade(room, member, { targetTeam, giveIds = [], receiveIds = [] }, now) {
  if (room.phase !== 'trading' || !room.trading) throw new Error('Trading is not active.');
  if (member.spectator || !member.team) throw new Error('Spectators cannot propose trades.');
  if (!room.teams?.[targetTeam] || targetTeam === member.team) throw new Error('Choose another participating team.');

  const myIds = [...new Set(giveIds)];
  const theirIds = [...new Set(receiveIds)];
  if (!myIds.length && !theirIds.length) throw new Error('Select at least one player to trade.');

  const myTeam = room.teams[member.team];
  const otherTeam = room.teams[targetTeam];
  const mySquadIds = new Set(myTeam.squad.map(p => p.id));
  const otherSquadIds = new Set(otherTeam.squad.map(p => p.id));

  if (myIds.some(id => !mySquadIds.has(id))) throw new Error('Some selected players are no longer in your squad.');
  if (theirIds.some(id => !otherSquadIds.has(id))) throw new Error(`Some selected players are no longer in ${targetTeam}'s squad.`);

  const nextMyCount = myTeam.squad.length - myIds.length + theirIds.length;
  const nextOtherCount = otherTeam.squad.length - theirIds.length + myIds.length;
  if (nextMyCount > MAX_SQUAD_SIZE) {
    throw new Error(`Your squad cannot exceed ${MAX_SQUAD_SIZE} players. Release ${nextMyCount - MAX_SQUAD_SIZE} player(s) under Squads to make space for this trade.`);
  }
  if (nextOtherCount > MAX_SQUAD_SIZE) {
    throw new Error(`${targetTeam}'s squad cannot exceed ${MAX_SQUAD_SIZE} players. They must release ${nextOtherCount - MAX_SQUAD_SIZE} player(s) to make space for this trade.`);
  }

  const [teamA, teamB] = [member.team, targetTeam].sort();
  const isA = member.team === teamA;
  const key = pairKey(teamA, teamB);
  room.trading.proposals.set(key, {
    key,
    teamA,
    teamB,
    fromAIds: isA ? myIds : theirIds,
    fromBIds: isA ? theirIds : myIds,
    confirmedA: false,
    confirmedB: false,
    updatedBy: member.team,
    updatedAt: now
  });
  return room;
}

export function confirmTrade(room, member, targetTeam, now) {
  if (room.phase !== 'trading' || !room.trading) throw new Error('Trading is not active.');
  if (member.spectator || !member.team) throw new Error('Spectators cannot confirm trades.');
  if (!room.teams?.[targetTeam] || targetTeam === member.team) throw new Error('Invalid trade partner.');

  const key = pairKey(member.team, targetTeam);
  const prop = room.trading.proposals.get(key);
  if (!prop) throw new Error('No trade proposal exists with this team.');

  const teamA = room.teams[prop.teamA];
  const teamB = room.teams[prop.teamB];
  const idsA = new Set(teamA.squad.map(p => p.id));
  const idsB = new Set(teamB.squad.map(p => p.id));
  if (prop.fromAIds.some(id => !idsA.has(id)) || prop.fromBIds.some(id => !idsB.has(id))) {
    room.trading.proposals.delete(key);
    throw new Error('Squads changed; trade proposal was reset.');
  }

  const nextA = teamA.squad.length - prop.fromAIds.length + prop.fromBIds.length;
  const nextB = teamB.squad.length - prop.fromBIds.length + prop.fromAIds.length;
  if (nextA > MAX_SQUAD_SIZE || nextB > MAX_SQUAD_SIZE) {
    const over = [
      nextA > MAX_SQUAD_SIZE ? `${prop.teamA} (${nextA - MAX_SQUAD_SIZE})` : '',
      nextB > MAX_SQUAD_SIZE ? `${prop.teamB} (${nextB - MAX_SQUAD_SIZE})` : ''
    ].filter(Boolean).join(' and ');
    throw new Error(`Trade would exceed the ${MAX_SQUAD_SIZE}-player limit. Release player(s) under Squads to make space: ${over}.`);
  }

  if (member.team === prop.teamA) prop.confirmedA = true;
  else prop.confirmedB = true;

  if (prop.confirmedA && prop.confirmedB) {
    const moveA = new Set(prop.fromAIds);
    const moveB = new Set(prop.fromBIds);
    const playersFromA = teamA.squad.filter(p => moveA.has(p.id)).map(p => ({ ...p, soldTo: prop.teamB }));
    const playersFromB = teamB.squad.filter(p => moveB.has(p.id)).map(p => ({ ...p, soldTo: prop.teamA }));
    teamA.squad = [...teamA.squad.filter(p => !moveA.has(p.id)), ...playersFromB];
    teamB.squad = [...teamB.squad.filter(p => !moveB.has(p.id)), ...playersFromA];
    room.trading.proposals.delete(key);

    const mA = room.members.find(m => m.team === prop.teamA)?.name || prop.teamA;
    const mB = room.members.find(m => m.team === prop.teamB)?.name || prop.teamB;
    const listNames = list => (list.length ? list.map(p => p.name).join(', ') : 'no players');
    const summary = `🔄 Trade completed — ${prop.teamA} (${mA}) receives ${listNames(playersFromB)}; ${prop.teamB} (${mB}) receives ${listNames(playersFromA)}.`;
    postSystemChat(room, summary, now);
    room.trading.history.unshift({
      teamA: prop.teamA,
      teamB: prop.teamB,
      toA: playersFromB.map(p => p.name),
      toB: playersFromA.map(p => p.name),
      at: now
    });
  }
  return room;
}

export function claimFreeAgent(room, member, playerId, now) {
  if (room.phase !== 'trading' || !room.trading) throw new Error('Free-agent claims are only open during trading.');
  if (member.spectator || !member.team) throw new Error('Spectators cannot claim free agents.');
  const team = room.teams[member.team];
  if (team.squad.length >= MAX_SQUAD_SIZE) throw new Error(`Your squad is already full (${MAX_SQUAD_SIZE} players).`);

  const idx = room.trading.freeAgents.findIndex(p => p.id === playerId);
  if (idx === -1) throw new Error('That player is no longer available in the Free Agent Pool.');
  const [player] = room.trading.freeAgents.splice(idx, 1);
  team.squad.push({ ...player, soldPriceL: 0, soldTo: member.team });
  postSystemChat(room, `🆓 Free agent claimed — ${member.team} (${member.name}) signed ${player.name}.`, now);
  return room;
}

export function releasePlayer(room, member, playerId, now) {
  if (room.phase !== 'trading' || !room.trading) throw new Error('Player releases are only available during trading.');
  if (member.spectator || !member.team) throw new Error('Spectators cannot release players.');
  const team = room.teams[member.team];
  const idx = team.squad.findIndex(p => p.id === playerId);
  if (idx === -1) throw new Error('Player not found in your squad.');

  const [player] = team.squad.splice(idx, 1);
  const clean = { ...player };
  delete clean.soldPriceL;
  delete clean.soldTo;
  room.trading.freeAgents.push(clean);

  for (const [key, prop] of room.trading.proposals) {
    if (prop.fromAIds.includes(playerId) || prop.fromBIds.includes(playerId)) {
      room.trading.proposals.delete(key);
    }
  }
  postSystemChat(room, `📤 ${member.team} (${member.name}) released ${player.name} to the Free Agent Pool.`, now);
  return room;
}

export function closeTrading(room) {
  if (room.phase !== 'trading') throw new Error('Trading is not active.');
  for (const team of Object.values(room.teams || {})) {
    team.disqualified = team.squad.length < MIN_SQUAD_SIZE;
  }
  room.phase = 'xi';
  initXI(room);
  return room;
}

export function tradingAndChatView(room, viewerMember) {
  const viewerTeam = viewerMember && !viewerMember.spectator ? viewerMember.team : null;
  const chat = room.chat || [];
  if (!room.trading) return { chat, trading: null };

  const proposals = [];
  const privateChats = {};
  if (viewerTeam) {
    for (const prop of room.trading.proposals.values()) {
      if (prop.teamA === viewerTeam || prop.teamB === viewerTeam) proposals.push(prop);
    }
    for (const [key, msgs] of room.trading.privateChats.entries()) {
      const [a, b] = key.split('::');
      if (a === viewerTeam || b === viewerTeam) {
        privateChats[a === viewerTeam ? b : a] = msgs;
      }
    }
  }

  return {
    chat,
    trading: {
      freeAgents: room.trading.freeAgents,
      history: room.trading.history.slice(0, 20),
      proposals,
      privateChats
    }
  };
}
