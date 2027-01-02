import { randomBytes, randomUUID } from 'node:crypto';
import {
  claimFreeAgent as claimRoomFreeAgent,
  closeTrading as closeRoomTrading,
  confirmTrade as confirmRoomTrade,
  postMainChat,
  postPrivateChat,
  proposeTrade as proposeRoomTrade,
  releasePlayer as releaseRoomPlayer,
  tradingAndChatView
} from './trading.mjs';
import { closeXI as closeRoomXI, submitXI as submitRoomXI, xiView } from './xi.mjs';
import {
  auctionView,
  correctSale as correctRoomSale,
  endMainAuction,
  initAuction,
  pauseAuction as pauseRoomAuction,
  placeBid,
  resetTeamOnDeparture,
  resumeAuction as resumeRoomAuction,
  skipUnsold as skipRoomUnsold,
  startUnsoldRound as startRoomUnsoldRound,
  tickAuction,
  toggleUnsoldNomination
} from './auction.mjs';

export const TEAMS = ['India', 'Australia', 'South Africa', 'England', 'New Zealand', 'Pakistan', 'Sri Lanka', 'West Indies'];
export const TIMERS = [2, 5, 8, 10];
export const ROOM_TTL = 24 * 60 * 60 * 1000;

export class RoomStore {
  constructor({ now = Date.now } = {}) {
    this.now = now;
    this.rooms = new Map();
  }
  get(code) {
    const room = this.rooms.get(String(code).trim().toUpperCase());
    if (!room || this.now() - room.lastActivity >= ROOM_TTL) {
      if (room) this.rooms.delete(room.code);
      throw new Error('Room not found or expired.');
    }
    return room;
  }
  touch(room) { room.lastActivity = this.now(); }
  create({ name, team, format = 'ODI', timer = 5, spectator = false }) {
    if (!['ODI', 'Test'].includes(format) || !TIMERS.includes(timer)) throw new Error('Choose a valid format and timer.');
    const isSpectator = Boolean(spectator);
    this.validateMember(name, team, isSpectator);
    let code;
    do { code = randomBytes(3).toString('hex').toUpperCase(); } while (this.rooms.has(code));
    const room = { code, format, timer, phase: 'lobby', members: [], hostId: null, teams: null, auction: null, lastActivity: this.now() };
    this.rooms.set(code, room);
    const result = this.addMember(room, name, team, isSpectator);
    room.hostId = result.memberId;
    return { room, ...result };
  }
  validateMember(name, team, spectator) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 24) throw new Error('Enter a display name of 1–24 characters.');
    if (!spectator && !TEAMS.includes(team)) throw new Error('Choose an available team.');
  }
  addMember(room, name, team, spectator) {
    this.validateMember(name, team, spectator);
    if (!spectator && room.phase !== 'lobby' && (!room.teams || !room.teams[team])) {
      throw new Error('Only existing room teams can be claimed after the auction starts.');
    }
    if (!spectator && room.members.some(m => m.team === team)) throw new Error('That team has already been claimed.');
    const member = { id: randomUUID(), token: randomUUID(), name: name.trim(), team: spectator ? null : team, spectator, ready: false };
    room.members.push(member);
    this.touch(room);
    return { memberId: member.id, token: member.token };
  }
  join(code, { name, team, spectator = false }) {
    const room = this.get(code);
    return { room, ...this.addMember(room, name, team, Boolean(spectator)) };
  }
  member(room, token) {
    const member = room.members.find(m => m.token === token);
    if (!member) throw new Error('Your room session has ended. Join the room again.');
    return member;
  }
  resume(code, token) {
    const room = this.get(code);
    const member = this.member(room, token);
    this.touch(room);
    return { room, memberId: member.id, token };
  }
  ready(code, token, ready) {
    const room = this.get(code);
    const member = this.member(room, token);
    if (member.spectator) throw new Error('Spectators do not set readiness.');
    member.ready = Boolean(ready);
    this.touch(room);
    return room;
  }
  removeMemberFromRoom(room, member) {
    if (room.phase !== 'lobby' && !member.spectator && member.team) {
      resetTeamOnDeparture(room, member.team);
      if (room.teams) delete room.teams[member.team];
    }
    room.members = room.members.filter(m => m.id !== member.id);
    if (room.hostId === member.id) room.hostId = room.members.find(m => !m.spectator)?.id ?? null;
    this.touch(room);
    if (!room.hostId || (room.phase !== 'lobby' && room.members.filter(m => !m.spectator).length <= 1)) {
      this.rooms.delete(room.code);
    }
    return room;
  }
  leave(code, token) {
    const room = this.get(code);
    const member = this.member(room, token);
    return this.removeMemberFromRoom(room, member);
  }
  removeMember(code, token, targetMemberId) {
    const room = this.get(code);
    const host = this.hostMember(room, token);
    if (host.id === targetMemberId) throw new Error('Host cannot remove themselves.');
    const target = room.members.find(m => m.id === targetMemberId);
    if (!target) throw new Error('Member not found.');
    return this.removeMemberFromRoom(room, target);
  }
  hostMember(room, token) {
    const member = this.member(room, token);
    if (room.hostId !== member.id) throw new Error('Only the host can perform this action.');
    return member;
  }
  startAuction(code, token, random = Math.random) {
    const room = this.get(code);
    this.hostMember(room, token);
    if (room.phase !== 'lobby') throw new Error('Auction has already started.');
    const bidders = room.members.filter(m => !m.spectator);
    if (bidders.length < 2 || !bidders.every(m => m.ready)) throw new Error('At least 2 ready bidding members are required.');
    initAuction(room, this.now(), random);
    this.touch(room);
    return room;
  }
  bid(code, token, amountL) {
    const room = this.get(code);
    const member = this.member(room, token);
    placeBid(room, member, amountL, this.now());
    this.touch(room);
    return room;
  }
  pauseAuction(code, token) {
    const room = this.get(code);
    this.hostMember(room, token);
    pauseRoomAuction(room, this.now());
    this.touch(room);
    return room;
  }
  resumeAuction(code, token) {
    const room = this.get(code);
    this.hostMember(room, token);
    resumeRoomAuction(room, this.now());
    this.touch(room);
    return room;
  }
  setTimer(code, token, timer) {
    const room = this.get(code);
    this.hostMember(room, token);
    const next = Number(timer);
    if (!TIMERS.includes(next)) throw new Error('Choose a valid timer.');
    room.timer = next;
    if (room.auction && room.phase === 'auction') room.auction.pendingTimerSeconds = next;
    this.touch(room);
    return room;
  }
  endAuction(code, token) {
    const room = this.get(code);
    this.hostMember(room, token);
    endMainAuction(room);
    this.touch(room);
    return room;
  }
  correctSale(code, token, payload) {
    const room = this.get(code);
    this.hostMember(room, token);
    correctRoomSale(room, payload, this.now());
    this.touch(room);
    return room;
  }
  nominateUnsold(code, token, playerId) {
    const room = this.get(code);
    const member = this.member(room, token);
    toggleUnsoldNomination(room, member, playerId);
    this.touch(room);
    return room;
  }
  startUnsoldRound(code, token, random = Math.random) {
    const room = this.get(code);
    this.hostMember(room, token);
    startRoomUnsoldRound(room, this.now(), random);
    this.touch(room);
    return room;
  }
  skipUnsold(code, token) {
    const room = this.get(code);
    this.hostMember(room, token);
    skipRoomUnsold(room);
    this.touch(room);
    return room;
  }
  sendChat(code, token, text) {
    const room = this.get(code);
    const member = this.member(room, token);
    postMainChat(room, member, text, this.now());
    this.touch(room);
    return room;
  }
  sendPrivateChat(code, token, targetTeam, text) {
    const room = this.get(code);
    const member = this.member(room, token);
    postPrivateChat(room, member, targetTeam, text, this.now());
    this.touch(room);
    return room;
  }
  proposeTrade(code, token, payload) {
    const room = this.get(code);
    const member = this.member(room, token);
    proposeRoomTrade(room, member, payload, this.now());
    this.touch(room);
    return room;
  }
  confirmTrade(code, token, targetTeam) {
    const room = this.get(code);
    const member = this.member(room, token);
    confirmRoomTrade(room, member, targetTeam, this.now());
    this.touch(room);
    return room;
  }
  claimFreeAgent(code, token, playerId) {
    const room = this.get(code);
    const member = this.member(room, token);
    claimRoomFreeAgent(room, member, playerId, this.now());
    this.touch(room);
    return room;
  }
  releasePlayer(code, token, playerId) {
    const room = this.get(code);
    const member = this.member(room, token);
    releaseRoomPlayer(room, member, playerId, this.now());
    this.touch(room);
    return room;
  }
  closeTrading(code, token) {
    const room = this.get(code);
    this.hostMember(room, token);
    closeRoomTrading(room);
    this.touch(room);
    return room;
  }
  submitXI(code, token, payload) {
    const room = this.get(code);
    const member = this.member(room, token);
    submitRoomXI(room, member, payload, this.now());
    this.touch(room);
    return room;
  }
  closeXI(code, token) {
    const room = this.get(code);
    this.hostMember(room, token);
    closeRoomXI(room);
    this.touch(room);
    return room;
  }
  tickRoom(room) {
    return tickAuction(room, this.now());
  }
  view(room, viewerToken = null) {
    const bidders = room.members.filter(m => !m.spectator).length;
    const pool = room.phase === 'lobby' ? TEAMS : Object.keys(room.teams || {});
    const viewer = viewerToken ? room.members.find(m => m.token === viewerToken) : null;
    const isHost = viewer ? viewer.id === room.hostId : true;
    return {
      code: room.code, format: room.format, timer: room.timer, hostId: room.hostId,
      canStart: room.phase === 'lobby' && bidders >= 2 && room.members.filter(m => !m.spectator).every(m => m.ready),
      members: room.members.map(({ id, name, team, spectator, ready }) => ({ id, name, team, spectator, ready })),
      availableTeams: pool.filter(t => !room.members.some(m => m.team === t)),
      ...auctionView(room, this.now(), isHost),
      ...tradingAndChatView(room, viewer),
      ...xiView(room, viewer)
    };
  }
  prune() {
    for (const [code, room] of this.rooms) if (this.now() - room.lastActivity >= ROOM_TTL) this.rooms.delete(code);
  }
}
