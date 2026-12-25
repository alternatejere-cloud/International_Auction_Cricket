export const XI_SIZE = 11;
export const MIN_WK = 1;
export const MIN_BOWLERS = 5;

export function initXI(room) {
  room.xi = {
    submissions: new Map(),
    locked: false
  };
  const eligible = Object.values(room.teams || {}).filter(t => !t.disqualified);
  if (eligible.length === 0) {
    room.xi.locked = true;
    room.phase = 'complete';
  }
}

export function submitXI(room, member, { playerIds = [], captainId, viceCaptainId }, now) {
  if (room.phase !== 'xi' || !room.xi || room.xi.locked) {
    throw new Error('Playing XI submissions are not open.');
  }
  if (member.spectator || !member.team) throw new Error('Spectators cannot submit a Playing XI.');
  const team = room.teams?.[member.team];
  if (!team) throw new Error('Team not found.');
  if (team.disqualified) throw new Error('Your team has fewer than 20 players and is disqualified from submitting a Playing XI.');

  if (!Array.isArray(playerIds) || playerIds.length !== XI_SIZE) {
    throw new Error(`Select exactly ${XI_SIZE} players for your Playing XI.`);
  }
  const uniqueIds = new Set(playerIds);
  if (uniqueIds.size !== XI_SIZE) throw new Error('Playing XI cannot contain duplicate players.');

  const squadMap = new Map(team.squad.map(p => [p.id, p]));
  const players = [];
  for (const id of playerIds) {
    const p = squadMap.get(id);
    if (!p) throw new Error('All selected players must belong to your squad.');
    players.push(p);
  }

  const wkCount = players.filter(p => p.role === 'Wicketkeeper').length;
  if (wkCount < MIN_WK) throw new Error(`Playing XI requires at least ${MIN_WK} genuine wicketkeeper.`);

  const bowlCount = players.filter(p => p.role === 'Bowler' || p.role === 'All-rounder').length;
  if (bowlCount < MIN_BOWLERS) throw new Error(`Playing XI requires at least ${MIN_BOWLERS} bowling options (Bowlers or All-rounders).`);

  if (!uniqueIds.has(captainId) || !uniqueIds.has(viceCaptainId)) {
    throw new Error('Captain and vice-captain must be selected from your Playing XI.');
  }
  if (captainId === viceCaptainId) {
    throw new Error('Captain and vice-captain must be different players.');
  }

  room.xi.submissions.set(member.team, {
    team: member.team,
    playerIds: [...playerIds],
    captainId,
    viceCaptainId,
    players,
    submittedAt: now
  });

  const eligible = Object.values(room.teams).filter(t => !t.disqualified);
  if (eligible.every(t => room.xi.submissions.has(t.name))) {
    room.xi.locked = true;
    room.phase = 'complete';
  }
  return room;
}

export function closeXI(room) {
  if (room.phase !== 'xi' || !room.xi) throw new Error('Playing XI phase is not active.');
  room.xi.locked = true;
  room.phase = 'complete';
  return room;
}

export function xiView(room, viewerMember) {
  if (!room.xi) return { xi: null };
  const viewerTeam = viewerMember && !viewerMember.spectator ? viewerMember.team : null;
  const submittedTeams = [...room.xi.submissions.keys()];
  const mySubmission = viewerTeam ? (room.xi.submissions.get(viewerTeam) ?? null) : null;

  let revealed = null;
  if (room.xi.locked) {
    revealed = Object.values(room.teams || {}).map(t => {
      const member = room.members.find(m => m.team === t.name);
      const sub = room.xi.submissions.get(t.name) ?? null;
      return {
        team: t.name,
        memberName: member?.name || 'Departed',
        disqualified: Boolean(t.disqualified),
        status: t.disqualified ? 'Disqualified' : sub ? 'Submitted' : 'Not Submitted',
        xi: sub
      };
    });
  }

  return {
    xi: {
      locked: room.xi.locked,
      submittedTeams,
      mySubmission,
      revealed
    }
  };
}
