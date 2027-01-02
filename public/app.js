const main = document.querySelector('#main');
const toast = document.querySelector('#toast');
const catDialog = document.querySelector('#catalogue-dialog');
const logoDialog = document.querySelector('#logo-dialog');
document.querySelector('#logo-button').onclick = () => logoDialog.showModal();
document.querySelector('#close-logo').onclick = () => logoDialog.close();
logoDialog.onclick = e => { if (e.target === logoDialog) logoDialog.close(); };
const catCache = {};
let catFormat = 'ODI';
async function openCatalogueDialog() {
  catDialog.showModal();
  await renderCatalogueModal();
}
async function renderCatalogueModal() {
  const listEl = document.querySelector('#cat-list');
  const countEl = document.querySelector('#cat-count');
  document.querySelector('#cat-tab-odi').classList.toggle('active', catFormat === 'ODI');
  document.querySelector('#cat-tab-test').classList.toggle('active', catFormat === 'Test');
  if (!catCache[catFormat]) {
    listEl.innerHTML = `<p class="sub" style="padding:12px 0">Loading ${catFormat} players…</p>`;
    try {
      const res = await api('/catalogue/' + catFormat);
      catCache[catFormat] = res.players || [];
    } catch (e) {
      listEl.innerHTML = `<p class="error">${escape(e.message)}</p>`;
      return;
    }
  }
  const q = (document.querySelector('#cat-search')?.value || '').trim().toLowerCase();
  const role = document.querySelector('#cat-role')?.value || 'All';
  const items = catCache[catFormat].filter(p =>
    (!q || p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q)) &&
    (role === 'All' || p.role === role)
  );
  countEl.textContent = `Showing ${items.length} of ${catCache[catFormat].length} ${catFormat} players`;
  listEl.innerHTML = items.length ? items.map(p => {
    const isLeg = String(p.status).toLowerCase() === 'retired';
    return `<div class="cat-row">
      <span><strong>${escape(p.name)}</strong> <span class="status-tag ${isLeg ? 'legend' : 'active'}" style="width:19px;height:19px;font-size:10px">${isLeg ? 'L' : 'A'}</span></span>
      <span class="sub">${escape(p.role)}</span>
      <span class="sub" title="${escape(p.country)}">${teamFlag(p.country) || escape(p.country)}</span>
      <strong>${formatL(p.basePriceL)}</strong>
    </div>`;
  }).join('') : '<p class="sub" style="padding:12px 0">No matching players.</p>';
}
document.querySelector('#catalogue-button').onclick = openCatalogueDialog;
document.querySelector('#room-catalogue-button').onclick = openCatalogueDialog;
document.querySelector('#close-catalogue').onclick = () => catDialog.close();
document.querySelector('#cat-tab-odi').onclick = () => { catFormat = 'ODI'; renderCatalogueModal(); };
document.querySelector('#cat-tab-test').onclick = () => { catFormat = 'Test'; renderCatalogueModal(); };
document.querySelector('#cat-search').oninput = () => renderCatalogueModal();
document.querySelector('#cat-role').onchange = () => renderCatalogueModal();
const paddleIcon = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="2" width="14" height="12" rx="3"/><rect x="10.5" y="14" width="3" height="8" rx="1.5"/></svg>`;
const gavelSvg = `<svg class="gavel-swing" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m14.7 3.3 6 6a1 1 0 0 1 0 1.4l-2.3 2.3a1 1 0 0 1-1.4 0l-.6-.6-3.1 3.1 3.6 3.6a1.5 1.5 0 0 1-2.1 2.1l-3.6-3.6-2.4 2.4a1 1 0 0 1-1.4 0L5.1 17.7a1 1 0 0 1 0-1.4l2.4-2.4-1.2-1.2a1 1 0 0 1 0-1.4l2.3-2.3a1 1 0 0 1 1.4 0l.6.6 3.1-3.1-.6-.6a1 1 0 0 1 0-1.4l1.6-1.2z"/></svg>`;
const crownSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2H3v-2zm0-2 2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>`;
const TEAM_META = {
  India: { flagCode: 'in', color: '#1d4ed8' },
  Australia: { flagCode: 'au', color: '#eab308' },
  'South Africa': { flagCode: 'za', color: '#15803d' },
  England: { flagCode: 'gb-eng', color: '#dc2626' },
  'New Zealand': { flagCode: 'nz', color: '#475569' },
  Pakistan: { flagCode: 'pk', color: '#166534' },
  'Sri Lanka': { flagCode: 'lk', color: '#1e3a8a' },
  'West Indies': { flagImg: '/logos/west-indies.png', color: '#7f1d1d' }
};
const TEAM_CREST = {
  India: 'india',
  Australia: 'australia',
  'South Africa': 'south-africa',
  England: 'england',
  'New Zealand': 'new-zealand',
  Pakistan: 'pakistan',
  'Sri Lanka': 'sri-lanka',
  'West Indies': 'west-indies'
};
const teamCrest = name => {
  const slug = TEAM_CREST[name];
  if (!slug) return '';
  return `<span class="team-flag" aria-hidden="true"><img class="team-crest-img" src="/logos/${slug}.png" alt="" width="24" height="22" loading="lazy"></span>`;
};
const teamCrestLabel = name => name ? `<span class="team-label">${teamCrest(name)}${escape(name)}</span>` : '';
const teamFlag = name => {
  const m = TEAM_META[name];
  if (!m) return '';
  if (m.flagImg) return `<span class="team-flag" aria-hidden="true"><img class="team-crest-img" src="${m.flagImg}" alt="" width="22" height="20" loading="lazy"></span>`;
  if (m.flagSvg) return `<span class="team-flag" aria-hidden="true">${m.flagSvg}</span>`;
  return `<span class="team-flag" aria-hidden="true"><img class="team-flag-img" src="https://flagcdn.com/w40/${m.flagCode}.png" alt="" width="20" height="14" loading="lazy"></span>`;
};
const teamColor = name => TEAM_META[name]?.color || '#244855';
const teamLabel = name => name ? `<span class="team-label">${teamFlag(name)}${escape(name)}</span>` : '';
let lastBidSeen = null;
function ensureEclipse() {
  let el = document.querySelector('#eclipse-overlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'eclipse-overlay';
    el.className = 'eclipse-overlay hidden';
    document.body.appendChild(el);
  }
  return el;
}
function hideEclipse() {
  const el = document.querySelector('#eclipse-overlay');
  if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
}
let options = { teams: [], timers: [] };
let session = null, room = null, stream = null, mode = 'create', preview = null, toastTimer, tickTimer = null, clockOffset = 0, pendingBid = false;
let catalogue = [], catalogueFormat = null, activeTab = 'squads', seenChatCount = 0, lastPhase = null, seenLoadedFor = '', wasHost = null, lastTickSec = null, lastBidSoundToken = '';
let soundVolume = (() => { const v = Number(localStorage.getItem('auction_vol')); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.7; })();
let soundEnabled = localStorage.getItem('auction_sound') === '1' && soundVolume > 0;
let lastNonZeroVol = soundVolume > 0 ? soundVolume : 0.7;
const soundEngine = (() => {
  let ctx = null;
  let activeTick = null;
  const getCtx = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  const unlock = () => { if (soundEnabled && soundVolume > 0) getCtx(); };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  const cancelTick = () => {
    if (!activeTick || !ctx) return;
    try {
      const now = ctx.currentTime;
      activeTick.gain.gain.cancelScheduledValues(now);
      activeTick.gain.gain.setValueAtTime(0.0001, now);
      activeTick.osc.stop(now + 0.01);
    } catch {}
    activeTick = null;
  };
  const playBid = () => {
    if (!soundEnabled || soundVolume <= 0) return;
    cancelTick();
    try {
      const c = getCtx(), now = c.currentTime, v = soundVolume;
      [
        { type: 'triangle', freq: 520, peak: 0.22 * v, dur: 0.12 },
        { type: 'sine', freq: 880, peak: 0.16 * v, dur: 0.18 },
        { type: 'sine', freq: 140, peak: 0.26 * v, dur: 0.09 }
      ].forEach(n => {
        const osc = c.createOscillator(), g = c.createGain();
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(Math.max(0.0002, n.peak), now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.dur);
        osc.connect(g); g.connect(c.destination);
        osc.start(now); osc.stop(now + n.dur + 0.01);
      });
    } catch {}
  };
  const playTimerRunningOut = sec => {
    if (!soundEnabled || soundVolume <= 0) return;
    cancelTick();
    try {
      const c = getCtx(), now = c.currentTime, v = soundVolume;
      const cfg = sec === 1 ? { freq: 1100, dur: 0.14 } : sec === 2 ? { freq: 920, dur: 0.13 } : { freq: 780, dur: 0.13 };
      const osc = c.createOscillator(), gain = c.createGain();
      osc.type = sec === 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(cfg.freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.2 * v), now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + cfg.dur);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(now); osc.stop(now + cfg.dur + 0.01);
      activeTick = { osc, gain };
    } catch {}
  };
  return { unlock, playBid, playTimerRunningOut, cancelTick };
})();
function soundControlHtml(prefix) {
  const active = soundEnabled && soundVolume > 0;
  return `<div class="sound-control" title="Auction sound volume">
    <button class="sound-btn" id="${prefix}-sound-btn" type="button" aria-label="Toggle sound">${active ? '🔊' : '🔇'}</button>
    <input class="sound-slider" id="${prefix}-sound-vol" type="range" min="0" max="1" step="0.05" value="${active ? soundVolume : 0}" aria-label="Sound intensity">
  </div>`;
}
function bindSoundControl(prefix) {
  const btn = document.querySelector(`#${prefix}-sound-btn`);
  const slider = document.querySelector(`#${prefix}-sound-vol`);
  if (!btn || !slider) return;
  const syncUI = () => {
    const active = soundEnabled && soundVolume > 0;
    btn.textContent = active ? '🔊' : '🔇';
    slider.value = String(active ? soundVolume : 0);
  };
  btn.onclick = () => {
    if (soundEnabled && soundVolume > 0) {
      soundEnabled = false;
      soundEngine.cancelTick();
    } else {
      soundVolume = lastNonZeroVol || 0.7;
      soundEnabled = true;
      soundEngine.unlock();
      soundEngine.playBid();
    }
    try { localStorage.setItem('auction_sound', soundEnabled ? '1' : '0'); localStorage.setItem('auction_vol', String(soundVolume)); } catch {}
    syncUI();
  };
  slider.oninput = () => {
    const val = Number(slider.value);
    soundVolume = val;
    if (val > 0) {
      lastNonZeroVol = val;
      soundEnabled = true;
      soundEngine.unlock();
    } else {
      soundEnabled = false;
      soundEngine.cancelTick();
    }
    try { localStorage.setItem('auction_sound', soundEnabled ? '1' : '0'); localStorage.setItem('auction_vol', String(soundVolume)); } catch {}
    btn.textContent = soundEnabled && soundVolume > 0 ? '🔊' : '🔇';
  };
}
let seenPrivateCounts = {};
function seenStorageKey() {
  return room?.code && session?.memberId ? `auction_seen_${room.code}_${session.memberId}` : '';
}
function loadSeenCounts() {
  const id = room?.code && session?.memberId ? `${room.code}:${session.memberId}` : '';
  if (!id || seenLoadedFor === id) return;
  seenLoadedFor = id;
  seenChatCount = 0;
  seenPrivateCounts = {};
  try {
    const raw = localStorage.getItem(seenStorageKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.chat === 'number') seenChatCount = parsed.chat;
      if (parsed.priv && typeof parsed.priv === 'object') seenPrivateCounts = parsed.priv;
    }
  } catch {}
}
function saveSeenCounts() {
  const key = seenStorageKey();
  if (!key) return;
  try { localStorage.setItem(key, JSON.stringify({ chat: seenChatCount, priv: seenPrivateCounts })); } catch {}
}
const expandedSquads = new Set(), expandedSets = new Set([1]);
let playerFilter = { q: '', role: 'All', status: 'All' }, unsoldQuery = '';
let tradePartner = '', giveIds = new Set(), receiveIds = new Set(), tradeSearchA = '', tradeSearchB = '', faQuery = '';
let xiDraftIds = [], xiCaptain = '', xiVice = '', xiSearch = '', xiLoadedSub = false, splitPercent = 44, tradeSplitPercent = 58;
let squadsQuery = '', activityQuery = '';
const draftSetup = { name: '', team: '', format: 'ODI', timer: 5, code: '' };
const lastKeys = {};
const changed = (slot, val) => {
  const key = typeof val === 'string' ? val : JSON.stringify(val);
  if (lastKeys[slot] === key) return false;
  lastKeys[slot] = key;
  return true;
};
const resetKeys = () => { for (const k of Object.keys(lastKeys)) delete lastKeys[k]; };
const smartChatUpdate = (box, html) => {
  if (!box) return;
  const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  box.innerHTML = html;
  if (nearBottom) box.scrollTop = box.scrollHeight;
};
const keepScroll = (el, fn) => {
  if (!el) return fn();
  const top = el.scrollTop;
  fn();
  el.scrollTop = top;
};
const MAX_BID_L = 4000;
const formatL = l => l >= 100 ? `₹${Number.isInteger(l / 100) ? l / 100 : (l / 100).toFixed(2).replace(/0$/, '')} Cr` : `₹${l} L`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const notify = message => {
  toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
};
function askConfirm(title, message, okLabel = 'Confirm', danger = false) {
  return new Promise(resolve => {
    const dlg = document.querySelector('#confirm-dialog');
    const okBtn = document.querySelector('#confirm-ok');
    document.querySelector('#confirm-title').textContent = title;
    document.querySelector('#confirm-message').textContent = message;
    okBtn.textContent = okLabel;
    okBtn.className = danger ? 'danger-btn' : 'primary';
    const done = val => { dlg.close(); resolve(val); };
    okBtn.onclick = () => done(true);
    document.querySelector('#confirm-cancel').onclick = () => done(false);
    document.querySelector('#confirm-close').onclick = () => done(false);
    dlg.oncancel = e => { e.preventDefault(); done(false); };
    dlg.showModal();
  });
}
function askCorrectSale(playerName, currentTeam, teamNames) {
  return new Promise(resolve => {
    const dlg = document.querySelector('#correct-dialog');
    const sel = document.querySelector('#correct-team');
    const reasonInput = document.querySelector('#correct-reason');
    document.querySelector('#correct-title').textContent = `Correct sale — ${playerName}`;
    sel.innerHTML = `<option value="">Return to Unsold pool</option>` +
      teamNames.filter(n => n !== currentTeam).map(n => `<option value="${escape(n)}">${escape(n)}</option>`).join('');
    reasonInput.value = '';
    const done = val => { dlg.close(); resolve(val); };
    document.querySelector('#correct-form').onsubmit = e => {
      e.preventDefault();
      const reason = reasonInput.value.trim();
      if (!reason) return;
      done({ newTeam: sel.value || null, reason });
    };
    document.querySelector('#correct-cancel').onclick = () => done(null);
    document.querySelector('#correct-close').onclick = () => done(null);
    dlg.oncancel = e => { e.preventDefault(); done(null); };
    dlg.showModal();
    reasonInput.focus();
  });
}
async function api(path, data) {
  const response = await fetch('/api' + path, data === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Something went wrong.');
  return result;
}
const art = `<svg class="hero-art" viewBox="0 0 420 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#8ebfe5" stroke-opacity=".15"/></pattern>
    <linearGradient id="field" x2="1" y2="1"><stop stop-color="#387698"/><stop offset="1" stop-color="#255571"/></linearGradient>
  </defs>
  <rect width="420" height="270" fill="url(#grid)"/>
  <g transform="translate(220 137) rotate(-17)">
    <ellipse rx="188" ry="111" fill="#183b59" stroke="#79a9ca" stroke-width="2"/>
    <ellipse rx="174" ry="101" fill="none" stroke="#5a8eaf" stroke-width="8" stroke-dasharray="3 4"/>
    <ellipse rx="160" ry="91" fill="url(#field)" stroke="#a1c6df" stroke-width="2"/>
    <ellipse rx="149" ry="81" fill="none" stroke="#85b4d1" stroke-width="1.5"/>
    <ellipse rx="95" ry="56" fill="none" stroke="#85b4d1" stroke-dasharray="5 5"/>
    <rect x="-43" y="-11" width="86" height="22" rx="2" fill="#b0c7d2" stroke="#d3e4eb"/>
    <path d="M-34 -15V15M34 -15V15M-39 -8V8M39 -8V8" stroke="#e4eff4" stroke-width="2"/>
    <circle cx="-95" cy="0" r="4" fill="#d3e6f2"/><circle cx="87" cy="30" r="4" fill="#d3e6f2"/>
    <circle cx="32" cy="-50" r="4" fill="#d3e6f2"/><circle cx="-44" cy="44" r="4" fill="#d3e6f2"/>
  </g>
</svg>`;
function field(label, id, control) { return '<div class="field"><label for="' + id + '">' + label + '</label>' + control + '</div>'; }
function select(id, values, selected) {
  return '<select id="' + id + '" required>' + values.map(v => '<option value="' + escape(v) + '"' + (v === selected ? ' selected' : '') + '>' + escape(v) + '</option>').join('') + '</select>';
}
function home() {
  hideEclipse();
  document.body.classList.remove('in-room', 'format-odi', 'format-test');
  stream?.close(); stream = null; clearInterval(tickTimer); tickTimer = null; room = null; session = null;
  main.innerHTML = `<section class="hero hero-banner"><img src="/hero.jpg" alt="Global Cricket Auction — One World. One Game. One Ultimate XI."></section>
    <div class="section-heading"><div><h2>Room setup</h2><p class="sub">Create a new auction room or join your group.</p></div></div>
    <div class="flow"><section class="card" id="setup"></section>
    <aside class="card"><h3>Auction overview</h3><p class="sub">The essentials for every room</p>
      <div class="facts"><div class="fact"><strong>252</strong><span>Players per format</span></div>
      <div class="fact"><strong>₹120 Cr</strong><span>Starting purse</span></div>
      <div class="fact"><strong>2–8</strong><span>Bidding members</span></div>
      <div class="fact"><strong>14</strong><span>Auction sets</span></div></div>
      <hr class="divider"><h3>How it works</h3>
      <ol class="steps"><li><span class="step-num">1</span> Create a room and invite members</li>
      <li><span class="step-num">2</span> Bid through the player sets</li>
      <li><span class="step-num">3</span> Trade and complete your squad</li>
      <li><span class="step-num">4</span> Submit your Playing XI</li></ol>
      <hr class="divider"><h3>Auction rules</h3>
      <ul class="rules-list" style="margin:12px 0 0;font-size:14px">
        <li>Choose ODI or Test with 252 players across 14 sets.</li>
        <li>Invite 2–8 bidding members. Spectators can watch.</li>
        <li>Each team starts with ₹120 Cr. The maximum bid is ₹40 Cr.</li>
        <li>Build a squad of 20–25 players, then select a Playing XI.</li>
        <li>The XI needs a genuine wicketkeeper and five bowling options.</li>
      </ul>
    </aside></div>`;
  setup();
}
function setup() {
  const panel = document.querySelector('#setup');
  const saveDraft = () => {
    const n = panel.querySelector('#name'); if (n) draftSetup.name = n.value;
    const c = panel.querySelector('#code'); if (c) draftSetup.code = c.value;
    const t = panel.querySelector('#team'); if (t) draftSetup.team = t.value;
    const f = panel.querySelector('#format'); if (f) draftSetup.format = f.value;
    const tm = panel.querySelector('#timer'); if (tm) draftSetup.timer = Number(tm.value);
  };
  const create = mode === 'create';
  const teamOptions = create ? [...options.teams, 'Spectator'] : preview ? [...preview.availableTeams, 'Spectator'] : [];
  const selectedTeam = teamOptions.includes(draftSetup.team) ? draftSetup.team : null;
  const currentTeam = selectedTeam || teamOptions[0] || '';
  const teamPickerHtml = `<div class="flag-select" id="team-select">
      <input type="hidden" id="team" value="${escape(currentTeam)}">
      <button type="button" class="flag-select-btn" id="team-select-btn" aria-haspopup="listbox" aria-expanded="false">
        <span class="flag-select-value">${currentTeam === 'Spectator' ? escape(currentTeam) : teamCrestLabel(currentTeam)}</span>
        <span class="flag-select-caret" aria-hidden="true">▾</span>
      </button>
      <div class="flag-select-menu hidden" id="team-select-menu" role="listbox">
        ${teamOptions.map(t => `<button type="button" role="option" class="flag-select-option${t === currentTeam ? ' selected' : ''}" data-value="${escape(t)}" aria-selected="${t === currentTeam}">${t === 'Spectator' ? escape(t) : teamCrestLabel(t)}</button>`).join('')}
      </div>
    </div>`;
  panel.innerHTML = `<div class="tabs" aria-label="Room setup">
    <button class="tab ${create ? 'active' : ''}" id="create-tab" type="button">Create room</button>
    <button class="tab ${!create ? 'active' : ''}" id="join-tab" type="button">Join room</button></div>
    <h3>${create ? 'Host a room' : 'Join an existing room'}</h3>
    <p class="sub">${create ? 'Set the format and claim your team.' : 'Enter the room code shared by your host.'}</p>
    <form id="room-form">
    ${create ? '' : field('Room code', 'code', '<input id="code" placeholder="6-character code" maxlength="6" required autocomplete="off" value="' + escape(preview?.code || draftSetup.code) + '">')}
    ${field('Display name', 'name', '<input id="name" placeholder="Your name" maxlength="24" required autocomplete="nickname" value="' + escape(draftSetup.name) + '">')}
    ${create || preview ? field('Team', 'team-select-btn', teamPickerHtml) : ''}
    ${create ? '<div class="row">' + field('Format', 'format', select('format', ['ODI','Test'], draftSetup.format)) +
      field('Bid timer', 'timer', '<select id="timer">' + options.timers.map(t => '<option' + (t === draftSetup.timer ? ' selected' : '') + ' value="' + t + '">' + t + ' seconds</option>').join('') + '</select>') + '</div>' : ''}
    ${!create && preview ? '<p class="sub">Room format · ' + escape(preview.format) + ' · ' + preview.timer + 's timer</p>' : ''}
    <p class="error hidden" id="form-error" role="alert"></p>
    <button class="primary full" type="submit">${create ? 'Create room' : preview ? 'Join room' : 'Find room'}</button></form>`;
  const tsWrap = panel.querySelector('#team-select');
  if (tsWrap) {
    const tsBtn = tsWrap.querySelector('#team-select-btn');
    const tsMenu = tsWrap.querySelector('#team-select-menu');
    const tsInput = tsWrap.querySelector('#team');
    const closeMenu = () => { tsMenu.classList.add('hidden'); tsBtn.setAttribute('aria-expanded', 'false'); };
    tsBtn.onclick = e => {
      e.stopPropagation();
      const open = tsMenu.classList.toggle('hidden');
      tsBtn.setAttribute('aria-expanded', String(!open));
    };
    tsMenu.querySelectorAll('.flag-select-option').forEach(opt => {
      opt.onclick = () => {
        const val = opt.dataset.value;
        tsInput.value = val;
        tsBtn.querySelector('.flag-select-value').innerHTML = val === 'Spectator' ? escape(val) : teamCrestLabel(val);
        tsMenu.querySelectorAll('.flag-select-option').forEach(o => {
          const sel = o === opt;
          o.classList.toggle('selected', sel);
          o.setAttribute('aria-selected', String(sel));
        });
        saveDraft();
        closeMenu();
      };
    });
    document.addEventListener('click', e => { if (!tsWrap.contains(e.target)) closeMenu(); });
    tsWrap.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); tsBtn.focus(); } });
  }
  panel.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('input', saveDraft);
    el.addEventListener('change', saveDraft);
  });
  document.querySelector('#create-tab').onclick = () => { saveDraft(); mode = 'create'; preview = null; setup(); };
  document.querySelector('#join-tab').onclick = () => { saveDraft(); mode = 'join'; preview = null; setup(); };
  document.querySelector('#room-form').onsubmit = async event => {
    event.preventDefault();
    const value = id => document.querySelector('#' + id)?.value.trim() || '';
    const button = event.currentTarget.querySelector('button[type=submit]');
    const error = document.querySelector('#form-error'); error.classList.add('hidden'); button.disabled = true;
    try {
      if (create) {
        const team = value('team');
        enter(await api('/rooms', { name: value('name'), team, spectator: team === 'Spectator', format: value('format'), timer: Number(value('timer')) }));
      } else if (!preview || value('code').toUpperCase() !== preview.code) {
        preview = await api('/rooms/' + encodeURIComponent(value('code').toUpperCase()));
        setup(); document.querySelector('#name').focus();
      } else {
        const team = value('team');
        enter(await api('/rooms/' + preview.code + '/join', { name: value('name'), team, spectator: team === 'Spectator' }));
      }
    } catch (e) { error.textContent = e.message; error.classList.remove('hidden'); }
    finally { button.disabled = false; }
  };
}
function renderRoom() {
  if (!room) return;
  if (room.auction?.serverNow) clockOffset = room.auction.serverNow - Date.now();
  ensureCatalogue(room.format);
  if (room.phase !== 'lobby') {
    if (document.querySelector('#auction-shell')) updateAuction();
    else renderAuction();
  } else {
    clearInterval(tickTimer); tickTimer = null;
    if (document.querySelector('#lobby-shell')) updateLobby();
    else lobby();
  }
}
async function ensureCatalogue(format) {
  if (catalogueFormat === format && catalogue.length) return;
  catalogueFormat = format;
  try {
    const res = await api('/catalogue/' + format);
    catalogue = res.players || [];
    if (activeTab === 'players') renderPlayersResults();
    if (document.querySelector('#lobby-catalogue-list')) renderLobbyCatalogue();
  } catch { /* ignore */ }
}
function enter(result) {
  document.body.classList.add('in-room');
  document.body.classList.toggle('format-odi', result.room.format === 'ODI');
  document.body.classList.toggle('format-test', result.room.format === 'Test');
  resetKeys();
  lastPhase = null;
  activeTab = result.room.phase === 'auction' ? 'squads' : 'auction';
  session = { code: result.room.code, token: result.token, memberId: result.memberId };
  localStorage.setItem('cricket-room', JSON.stringify(session));
  room = result.room;
  history.replaceState(null, '', '/?room=' + room.code);
  renderRoom();
  stream?.close();
  stream = new EventSource('/api/rooms/' + room.code + '/events?token=' + encodeURIComponent(session.token));
  stream.onmessage = event => { room = JSON.parse(event.data); renderRoom(); };
  stream.onerror = () => notify('Connection interrupted. Reconnecting…');
}
function lobby() {
  const me = room.members.find(m => m.id === session.memberId);
  if (!me) { exitRoom(); notify('Your room session has ended.'); return; }
  main.innerHTML = `<div id="lobby-shell">
    <section class="lobby-head"><div><div class="eyebrow">Pre-auction lobby</div>
      <h1>Room ${escape(room.code)}</h1><p class="sub">${escape(room.format)} format · ${room.timer}s bid timer</p></div>
      <div class="actions">${soundControlHtml('lobby')}
      <button class="text-button" id="copy">Copy invite link</button>
      <button class="text-button" id="leave">Leave room</button></div></section>
    <div class="lobby-grid">
      <section class="card" id="lobby-members-card"></section>
      <aside class="card" id="lobby-status-card"></aside>
    </div>
    <div class="lobby-grid" style="margin-top:18px">
      <section class="card">
        <h3>Catalogue preview (${escape(room.format)} · 252 players)</h3>
        <p class="sub" style="margin-bottom:10px">Browse players, roles, and base prices before the auction starts.</p>
        <input id="lobby-cat-search" placeholder="Search player or country…" style="margin-bottom:10px">
        <div id="lobby-catalogue-list" class="sales-list" style="max-height:260px;overflow-y:auto"></div>
      </section>
      <section class="card">
        <h3>Room chat</h3>
        <p class="sub" style="margin-bottom:10px">Open to all bidding members and spectators.</p>
        <div class="chat-box" id="lobby-chat-box"></div>
        <form class="chat-form" id="lobby-chat-form">
          <input id="lobby-chat-input" maxlength="160" placeholder="Write a message…" required autocomplete="off">
          <button class="primary" type="submit">Send</button>
        </form>
      </section>
    </div>
  </div>`;

  bindSoundControl('lobby');
  document.querySelector('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(location.origin + '/?room=' + room.code); notify('Invite link copied.'); }
    catch { notify('Room code: ' + room.code); }
  };
  document.querySelector('#leave').onclick = async () => {
    const currentMe = room.members.find(m => m.id === session.memberId);
    const msg = currentMe?.spectator ? 'Leave this room?' : 'Your team will become available to other members.';
    if (!await askConfirm('Leave room?', msg, 'Leave room', true)) return;
    try { await api('/rooms/' + room.code + '/leave', { token: session.token }); }
    catch (e) {
      if (!/not found|expired|ended/i.test(e.message)) { notify(e.message); return; }
    }
    exitRoom();
  };
  document.querySelector('#lobby-cat-search').oninput = () => renderLobbyCatalogue();
  document.querySelector('#lobby-chat-form').onsubmit = async e => {
    e.preventDefault();
    const input = document.querySelector('#lobby-chat-input');
    const text = input.value.trim();
    if (!text) return;
    try {
      const res = await api('/rooms/' + room.code + '/chat', { token: session.token, text });
      input.value = ''; room = res.room; renderRoom();
    } catch (err) { notify(err.message); }
  };
  updateLobby();
}
function updateLobby() {
  const me = room.members.find(m => m.id === session.memberId);
  if (!me) { exitRoom(); notify('Your room session has ended.'); return; }
  const bidders = room.members.filter(m => !m.spectator);
  const watchers = room.members.filter(m => m.spectator);
  const isHost = me.id === room.hostId;
  const memberCard = m => `<div class="member"><div class="avatar">${m.team ? teamFlag(m.team) : escape(m.name.slice(0,2).toUpperCase())}</div>
    <div class="member-info"><strong>${m.team ? teamLabel(m.team) : 'Spectator'}</strong><span>${escape(m.name)}${m.id === room.hostId ? ' (H)' : ''}${m.id === session.memberId ? ' · You' : ''}</span></div>
    <span class="badge ${m.ready ? 'ready' : ''}">${m.spectator ? 'Watching' : m.ready ? 'Ready' : 'Waiting'}</span></div>`;

  const membersCard = document.querySelector('#lobby-members-card');
  if (membersCard && changed('lobby-members', [room.members, room.hostId])) {
    membersCard.innerHTML = `<h2>Bidding teams</h2>
      <p class="sub">${bidders.length} of 8 teams joined</p><div class="member-list">${bidders.map(memberCard).join('')}</div>
      ${watchers.length ? '<hr class="divider"><h3>Spectators</h3><div class="member-list">' + watchers.map(memberCard).join('') + '</div>' : ''}
      ${!me.spectator ? '<button class="primary full" id="ready">' + (me.ready ? 'Mark not ready' : 'Mark ready') + '</button>' : '<p class="sub" style="margin-top:14px">You are watching as a spectator. Spectators can use shared chat and do not count toward readiness.</p>'}`;
    const ready = document.querySelector('#ready');
    if (ready) ready.onclick = async () => {
      ready.disabled = true;
      try { const result = await api('/rooms/' + room.code + '/ready', { token: session.token, ready: !me.ready }); room = result.room; renderRoom(); }
      catch (e) { notify(e.message); ready.disabled = false; }
    };
  }

  const statusCard = document.querySelector('#lobby-status-card');
  if (statusCard && changed('lobby-status', [room.format, room.timer, room.canStart, bidders.length, bidders.filter(m => m.ready).length, isHost])) {
    statusCard.innerHTML = `<h3>Room status</h3>
      <div class="meta-line"><span>Format</span><strong>${escape(room.format)}</strong></div>
      <div class="meta-line"><span>Starting purse</span><strong>₹120 Cr</strong></div>
      <div class="meta-line"><span>Bid timer</span><strong>${room.timer}s</strong></div>
      <div class="meta-line"><span>Ready</span><strong>${bidders.filter(m => m.ready).length}/${bidders.length}</strong></div>
      <hr class="divider"><p class="sub">${bidders.length < 2 ? 'Invite at least one more bidding member.' : room.canStart ? 'All bidding members are ready.' : 'Waiting for members to mark ready.'}</p>
      ${isHost ? `<button class="primary full" id="start-auction" ${room.canStart ? '' : 'disabled'}>Start auction</button>` : ''}`;
    const startBtn = document.querySelector('#start-auction');
    if (startBtn) startBtn.onclick = async () => {
      startBtn.disabled = true;
      try { const result = await api('/rooms/' + room.code + '/auction/start', { token: session.token }); room = result.room; renderRoom(); }
      catch (e) { notify(e.message); startBtn.disabled = false; }
    };
  }

  const chatBox = document.querySelector('#lobby-chat-box');
  if (chatBox && changed('lobby-chat', room.chat || [])) {
    const msgs = room.chat || [];
    smartChatUpdate(chatBox, renderBubbles(msgs, session?.memberId));
  }
  if (changed('lobby-cat', [catalogue.length, document.querySelector('#lobby-cat-search')?.value || ''])) {
    renderLobbyCatalogue();
  }
}
function renderLobbyCatalogue() {
  const list = document.querySelector('#lobby-catalogue-list');
  if (!list) return;
  if (!catalogue.length) { list.innerHTML = '<p class="sub">Loading player catalogue…</p>'; return; }
  const q = (document.querySelector('#lobby-cat-search')?.value || '').trim().toLowerCase();
  const items = catalogue.filter(p => !q || p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q) || p.role.toLowerCase().includes(q));
  list.innerHTML = items.slice(0, 60).map(p => `<div class="player-row">
    <span><strong>${escape(p.name)}</strong> <span class="sub">· ${escape(p.country)} · ${escape(p.role)}</span></span>
    <span class="badge">${formatL(p.basePriceL)}</span>
  </div>`).join('') || '<p class="sub">No matching players.</p>';
}
function renderAuction() {
  const me = room.members.find(m => m.id === session.memberId);
  if (!me) { exitRoom(); notify('Your room session has ended.'); return; }
  const isHost = me.id === room.hostId;
  main.innerHTML = `<div id="auction-shell">
    <section class="lobby-head" style="margin-bottom:16px">
      <div><div class="eyebrow">${escape(room.format)} Live Auction</div><h1>Room ${escape(room.code)}</h1>
      <p class="sub" id="auction-sub"></p></div>
      <div class="actions">${soundControlHtml('room')}
      <button class="text-button" id="copy-code">Copy invite link</button>
      <button class="text-button" id="leave-auction">Leave room</button></div>
    </section>
    <div id="host-bar-slot"></div>
    <div id="phase-banner" class="phase-banner hidden"></div>
    <div id="mobile-sticky" class="mobile-sticky"></div>
    <div class="auction-split" id="auction-split" style="--split-left:${splitPercent}%">
      <section class="sticky-auction" id="sticky-auction"></section>
      <div class="split-resizer" id="split-resizer" role="separator" aria-orientation="vertical" aria-label="Resize auction and panel width"></div>
      <div id="right-pane">
        <div class="nav-tabs" role="tablist">
          <button class="nav-tab hidden" data-tab="auction" id="phase-tab-btn" type="button">Phase</button>
          <button class="nav-tab ${activeTab === 'squads' ? 'active' : ''}" data-tab="squads" type="button">Squads</button>
          <button class="nav-tab ${activeTab === 'players' ? 'active' : ''}" data-tab="players" id="players-tab-btn" type="button">Players</button>
          <button class="nav-tab ${activeTab === 'chat' ? 'active' : ''}" data-tab="chat" id="chat-tab-btn" type="button">Chat</button>
        </div>
        <section id="tab-auction" class="${activeTab === 'auction' ? '' : 'hidden'}">
          <div id="unsold-panel" class="hidden"></div>
          <div id="trading-panel" class="hidden"></div>
          <div id="xi-panel" class="hidden"></div>
        </section>
        <section id="tab-squads" class="${activeTab === 'squads' ? '' : 'hidden'}">
          <div class="card" style="margin-bottom:14px">
            <input id="squads-search" placeholder="Search teams or players in squads…" value="${escape(squadsQuery)}">
          </div>
          <div id="squads-list"></div>
        </section>
        <section id="tab-players" class="${activeTab === 'players' ? '' : 'hidden'}">
          <div class="card">
            <div class="filter-bar">
              <input id="p-search" placeholder="Search player or country…" value="${escape(playerFilter.q)}">
              <select id="p-role">${['All', 'Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper'].map(r => `<option${playerFilter.role === r ? ' selected' : ''}>${r}</option>`).join('')}</select>
              <select id="p-status">${['All', 'Sold', 'Unsold', 'Upcoming'].map(s => `<option${playerFilter.status === s ? ' selected' : ''}>${s}</option>`).join('')}</select>
            </div>
            <div id="players-results"></div>
          </div>
        </section>
        <section id="tab-chat" class="${activeTab === 'chat' ? '' : 'hidden'}">
          <div class="chat-split full-pane" id="main-chat-split" style="--trade-split:${tradeSplitPercent}%">
            <div class="card">
              <h3>Main chat</h3>
              <p class="sub" style="margin-bottom:10px">Shared with all members and spectators (latest 50 messages, up to 160 chars).</p>
              <div class="chat-box" id="main-chat-box"></div>
              <form class="chat-form" id="main-chat-form">
                <input id="main-chat-input" maxlength="160" placeholder="Write a message…" required autocomplete="off">
                <button class="primary" type="submit">Send</button>
              </form>
            </div>
            <div class="split-resizer hidden" id="main-trade-resizer" role="separator" aria-orientation="vertical" aria-label="Resize main chat and trade proposal"></div>
            <div id="trade-agreement-slot" class="hidden"></div>
          </div>
        </section>
      </div>
    </div>
  </div>`;

  const splitEl = document.querySelector('#auction-split');
  const resizer = document.querySelector('#split-resizer');
  if (splitEl && resizer) {
    resizer.onpointerdown = e => {
      e.preventDefault();
      resizer.setPointerCapture(e.pointerId);
      resizer.classList.add('dragging');
      const onMove = ev => {
        const rect = splitEl.getBoundingClientRect();
        if (!rect.width) return;
        splitPercent = Math.min(72, Math.max(28, ((ev.clientX - rect.left) / rect.width) * 100));
        splitEl.style.setProperty('--split-left', splitPercent.toFixed(1) + '%');
      };
      const onUp = () => {
        resizer.classList.remove('dragging');
        resizer.removeEventListener('pointermove', onMove);
        resizer.removeEventListener('pointerup', onUp);
      };
      resizer.addEventListener('pointermove', onMove);
      resizer.addEventListener('pointerup', onUp);
    };
  }

  const mainTradeSplit = document.querySelector('#main-chat-split');
  const mainTradeResizer = document.querySelector('#main-trade-resizer');
  if (mainTradeSplit && mainTradeResizer) {
    mainTradeResizer.onpointerdown = e => {
      e.preventDefault();
      mainTradeResizer.setPointerCapture(e.pointerId);
      mainTradeResizer.classList.add('dragging');
      const onMove = ev => {
        const rect = mainTradeSplit.getBoundingClientRect();
        if (!rect.width) return;
        tradeSplitPercent = Math.min(72, Math.max(32, ((ev.clientX - rect.left) / rect.width) * 100));
        mainTradeSplit.style.setProperty('--trade-split', tradeSplitPercent.toFixed(1) + '%');
      };
      const onUp = () => {
        mainTradeResizer.classList.remove('dragging');
        mainTradeResizer.removeEventListener('pointermove', onMove);
        mainTradeResizer.removeEventListener('pointerup', onUp);
      };
      mainTradeResizer.addEventListener('pointermove', onMove);
      mainTradeResizer.addEventListener('pointerup', onUp);
    };
  }
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });
  document.querySelector('#main-chat-form').onsubmit = async e => {
    e.preventDefault();
    const input = document.querySelector('#main-chat-input');
    const text = input.value.trim();
    if (!text) return;
    try {
      const res = await api('/rooms/' + room.code + '/chat', { token: session.token, text });
      input.value = '';
      room = res.room; seenChatCount = (room.chat || []).length; saveSeenCounts(); renderRoom();
    } catch (err) { notify(err.message); }
  };
  document.querySelector('#squads-search').oninput = e => { squadsQuery = e.target.value; renderSquadsList(); };
  document.querySelector('#p-search').oninput = e => { playerFilter.q = e.target.value; renderPlayersResults(); };
  document.querySelector('#p-role').onchange = e => { playerFilter.role = e.target.value; renderPlayersResults(); };
  document.querySelector('#p-status').onchange = e => { playerFilter.status = e.target.value; renderPlayersResults(); };

  bindSoundControl('room');
  document.querySelector('#copy-code').onclick = async () => {
    try { await navigator.clipboard.writeText(location.origin + '/?room=' + room.code); notify('Invite link copied.'); }
    catch { notify('Room code: ' + room.code); }
  };
  document.querySelector('#leave-auction').onclick = async () => {
    const currentMe = room.members.find(m => m.id === session.memberId);
    const msg = currentMe?.spectator ? 'You will leave this room.' : 'Your team will reset and its players will return to the unsold pool.';
    if (!await askConfirm('Leave room?', msg, 'Leave room', true)) return;
    try { await api('/rooms/' + room.code + '/leave', { token: session.token }); }
    catch (e) {
      if (!/not found|expired|ended/i.test(e.message)) { notify(e.message); return; }
    }
    exitRoom();
  };
  const stickyObs = new IntersectionObserver(entries => {
    const bar = document.querySelector('#mobile-sticky');
    if (!bar) return;
    const offscreen = !entries[0].isIntersecting;
    bar.classList.toggle('visible', offscreen && room?.phase === 'auction');
  }, { rootMargin: '-65px 0px 0px 0px', threshold: 0 });
  stickyObs.observe(document.querySelector('#sticky-auction'));
  clearInterval(tickTimer);
  tickTimer = setInterval(updateTimerDisplay, 100);
  updateAuction();
}
function updateTimerDisplay() {
  const pill = document.querySelector('#timer-pill');
  const bar = document.querySelector('#timer-bar-fill');
  const mTimer = document.querySelector('#m-timer');
  const ecTimer = document.querySelector('#ec-timer');
  const a = room?.auction;
  if (!pill || !a) return;
  if (room.phase === 'complete' || a.status === 'complete') {
    pill.textContent = 'Complete'; pill.className = 'timer-pill paused';
    if (bar) { bar.style.width = '0%'; bar.className = 'timer-bar-fill'; }
    if (mTimer) mTimer.textContent = '';
    if (ecTimer) ecTimer.textContent = '';
    return;
  }
  if (a.status === 'gap') {
    pill.textContent = 'Next player…'; pill.className = 'timer-pill paused';
    if (bar) { bar.style.width = '0%'; bar.className = 'timer-bar-fill'; }
    if (mTimer) mTimer.textContent = 'Next…';
    if (ecTimer) ecTimer.textContent = 'Next…';
    return;
  }
  const remMs = a.status === 'paused' ? Math.max(0, a.pausedRemainingMs) : Math.max(0, a.deadlineAt - (Date.now() + clockOffset));
  const sec = Math.max(0, Math.ceil(remMs / 1000));
  const pct = Math.max(0, Math.min(100, (remMs / (a.timerSeconds * 1000)) * 100));
  pill.textContent = String(sec);
  if (mTimer) mTimer.textContent = a.status === 'paused' ? `Paused ${sec}s` : `${sec}s`;
  if (ecTimer) ecTimer.textContent = a.status === 'paused' ? `Paused ${sec}s` : `${sec}s`;
  let tone = '';
  if (sec <= 0) {
    tone = 't-crit';
    document.querySelectorAll('.bid-btn').forEach(b => { b.disabled = true; });
  } else if (sec === 1) tone = 't-crit';
  else if (sec === 2) tone = 't-hot';
  else if (sec === 3) tone = 't-warm';
  pill.className = tone ? `timer-pill ${tone}` : 'timer-pill';
  if (bar) {
    bar.style.width = pct.toFixed(1) + '%';
    bar.className = tone ? `timer-bar-fill ${tone}` : 'timer-bar-fill';
  }
  const bidToken = `${a.index}:${a.bidCount}`;
  if (a.status === 'bidding' && a.bidCount > 0 && lastBidSoundToken && lastBidSoundToken !== bidToken) {
    lastTickSec = null;
    soundEngine.playBid();
  }
  lastBidSoundToken = bidToken;
  if (a.status === 'bidding' && sec >= 1 && sec <= 3 && lastTickSec !== sec) {
    lastTickSec = sec;
    soundEngine.playTimerRunningOut(sec);
  } else if (sec > 3 || a.status !== 'bidding') {
    if (sec === 0 || a.status !== 'bidding') soundEngine.cancelTick();
    lastTickSec = null;
  }
}
async function submitBid(amountL, btn) {
  if (pendingBid) return;
  if (room?.auction?.status !== 'bidding' || Date.now() + clockOffset >= room.auction.deadlineAt) {
    document.querySelectorAll('.bid-btn').forEach(b => { b.disabled = true; });
    notify('Bidding has closed for this player.');
    return;
  }
  pendingBid = true;
  const orig = btn.innerHTML;
  btn.textContent = 'Bidding…';
  document.querySelectorAll('.bid-btn').forEach(b => b.disabled = true);
  try {
    const res = await api('/rooms/' + room.code + '/auction/bid', { token: session.token, amountL });
    room = res.room;
    renderRoom();
  } catch (e) {
    notify(e.message);
  } finally {
    pendingBid = false;
    if (btn.isConnected) btn.innerHTML = orig;
    updateAuction();
  }
}
function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === activeTab));
  ['auction', 'squads', 'players', 'chat'].forEach(t => {
    const el = document.querySelector('#tab-' + t);
    if (el) el.classList.toggle('hidden', t !== activeTab);
  });
  if (activeTab === 'players') renderPlayersResults();
  if (activeTab === 'squads') renderSquadsList();
  if (activeTab === 'chat') { seenChatCount = (room?.chat || []).length; saveSeenCounts(); renderMainChat(); }
  updateChatBadge();
}
function syncPhaseTab() {
  const btn = document.querySelector('#phase-tab-btn');
  const playersBtn = document.querySelector('#players-tab-btn');
  if (!btn || !room) return;
  if (playersBtn) {
    const hidePlayers = room.phase === 'trading';
    playersBtn.classList.toggle('hidden', hidePlayers);
    if (hidePlayers && activeTab === 'players') switchTab('auction');
  }
  const labels = { unsold: 'Unsold', trading: 'Private chat', xi: 'Playing XI', complete: 'Playing XI' };
  const label = labels[room.phase];
  if (label) {
    btn.textContent = label;
    btn.classList.remove('hidden');
    if (lastPhase !== room.phase) {
      lastPhase = room.phase;
      switchTab('auction');
    }
  } else {
    btn.classList.add('hidden');
    if (lastPhase !== room.phase) {
      lastPhase = room.phase;
      if (activeTab === 'auction') switchTab('squads');
    }
  }
}
function syncHostBar(isHost) {
  if (wasHost === false && isHost) notify('You are now the Host (H).');
  wasHost = isHost;
  const slot = document.querySelector('#host-bar-slot');
  if (!slot || !changed('host-bar', isHost)) return;
  if (!isHost) { slot.innerHTML = ''; return; }
  slot.innerHTML = `<div class="host-bar" id="host-bar">
    <div class="actions"><strong>Host controls</strong>
      <button class="text-button" id="pause-btn" type="button">Pause</button>
      <label style="display:flex;align-items:center;gap:6px">Timer
        <select id="host-timer">${options.timers.map(t => `<option value="${t}">${t}s</option>`).join('')}</select>
      </label>
      <span class="sub" id="pending-timer-note"></span>
    </div>
    <button class="danger-btn" id="end-auction-btn" type="button">End main auction</button>
  </div>`;
  slot.querySelector('#pause-btn').onclick = async () => {
    const action = room.auction?.status === 'paused' ? 'resume' : 'pause';
    try { const res = await api('/rooms/' + room.code + '/auction/' + action, { token: session.token }); room = res.room; renderRoom(); }
    catch (e) { notify(e.message); }
  };
  slot.querySelector('#host-timer').onchange = async e => {
    try { const res = await api('/rooms/' + room.code + '/auction/timer', { token: session.token, timer: Number(e.target.value) }); room = res.room; renderRoom(); notify('Timer updated.'); }
    catch (err) { notify(err.message); }
  };
  slot.querySelector('#end-auction-btn').onclick = async () => {
    if (!await askConfirm('End main auction?', 'All remaining unauctioned players will move to the unsold pool.', 'End auction', true)) return;
    try { const res = await api('/rooms/' + room.code + '/auction/end', { token: session.token }); room = res.room; renderRoom(); }
    catch (e) { notify(e.message); }
  };
}
function updateAuction() {
  const me = room.members.find(m => m.id === session.memberId);
  if (!me) { exitRoom(); return; }
  const a = room.auction;
  if (!a) return;
  loadSeenCounts();
  syncPhaseTab();
  syncHostBar(me.id === room.hostId);
  const sub = document.querySelector('#auction-sub');
  if (sub) sub.textContent = `${a.soldCount} sold · ${a.unsoldCount} unsold · ${a.index}/${a.total} processed`;

  const hostTimer = document.querySelector('#host-timer');
  if (hostTimer && document.activeElement !== hostTimer && Number(hostTimer.value) !== room.timer) hostTimer.value = String(room.timer);
  const pauseBtn = document.querySelector('#pause-btn');
  if (pauseBtn) {
    pauseBtn.textContent = a.status === 'paused' ? 'Resume' : 'Pause';
    pauseBtn.disabled = a.status === 'complete';
  }
  const endBtn = document.querySelector('#end-auction-btn');
  if (endBtn) endBtn.disabled = a.status === 'complete';
  const note = document.querySelector('#pending-timer-note');
  if (note) note.textContent = a.pendingTimerSeconds ? `Applies next bid/player (${a.pendingTimerSeconds}s)` : '';

  const splitEl = document.querySelector('#auction-split');
  const sticky = document.querySelector('#sticky-auction');
  const resizerEl = document.querySelector('#split-resizer');
  const banner = document.querySelector('#phase-banner');
  const fullPane = ['trading', 'xi', 'complete'].includes(room.phase);
  if (splitEl) splitEl.classList.toggle('full-pane', fullPane);
  if (sticky) sticky.classList.toggle('hidden', fullPane);
  if (resizerEl) resizerEl.classList.toggle('hidden', fullPane);
  if (banner) banner.classList.toggle('hidden', !fullPane);

  const myTeam = me.team ? room.teams.find(t => t.name === me.team) : null;
  const stickyKey = JSON.stringify([
    room.phase, a.status, a.index, a.currentBidL, a.leadingTeam, a.unsoldRound, a.unsoldCount,
    (a.nominations || []).length, (room.xi?.submittedTeams || []).length,
    myTeam?.purseL, myTeam?.squadCount, pendingBid, me.id === room.hostId,
    room.trading?.freeAgents?.length || 0, room.teams.filter(t => t.squadCount >= 20).length
  ]);
  if (changed('sticky', stickyKey)) {
    if (room.phase === 'complete') {
      hideEclipse();
      banner.innerHTML = `<div><span class="set-pill">Final Reveal</span> <strong style="margin-left:8px">Final Playing XIs</strong> <span class="sub">· All participating teams revealed below</span></div>
        <div class="actions">
          <button class="text-button" id="copy-all-xis" type="button">Copy all XIs</button>
          <button class="text-button" id="pdf-all-xis" type="button">Save as PDF</button>
          <button class="primary" id="end-to-dashboard" type="button">End &amp; return to dashboard</button>
        </div>`;
      banner.querySelector('#copy-all-xis').onclick = async () => {
        const revealed = room.xi?.revealed || [];
        const text = revealed.map(entry => {
          const xi = entry.xi;
          if (!xi) return `${entry.team} (${entry.memberName}) — ${entry.status}`;
          const cap = xi.players.find(p => p.id === xi.captainId)?.name || '';
          const vc = xi.players.find(p => p.id === xi.viceCaptainId)?.name || '';
          const wk = xi.players.find(p => p.role === 'Wicketkeeper')?.name || '';
          const lines = xi.players.map((p, i) => `  ${i + 1}. ${p.name} (${p.role})${p.id === xi.captainId ? ' [C]' : ''}${p.id === xi.viceCaptainId ? ' [VC]' : ''}`);
          return `${entry.team} (${entry.memberName})\nC: ${cap} | VC: ${vc} | WK: ${wk}\n${lines.join('\n')}`;
        }).join('\n\n');
        try {
          await navigator.clipboard.writeText(`International Cricket Auction — Room ${room.code} (${room.format})\n\n${text}`);
          notify('All Playing XIs copied.');
        } catch {
          notify('Unable to copy automatically.');
        }
      };
      banner.querySelector('#pdf-all-xis').onclick = () => {
        switchTab('auction');
        window.print();
      };
      banner.querySelector('#end-to-dashboard').onclick = async () => {
        if (!await askConfirm('Return to dashboard?', 'Exit this completed auction and return to the home dashboard.', 'Back to dashboard')) return;
        exitRoom();
      };
    } else if (room.phase === 'xi') {
      const isHost = me.id === room.hostId;
      const eligible = room.teams.filter(t => !t.disqualified);
      const subCount = (room.xi?.submittedTeams || []).length;
      banner.innerHTML = `<div><span class="set-pill">Playing XI</span> <strong style="margin-left:8px">Select Your Playing XI</strong> <span class="sub">· ${subCount}/${eligible.length} eligible teams submitted (private until reveal)</span></div>
        ${isHost ? `<button class="danger-btn" id="close-xi-btn" type="button">Reveal all XIs now</button>` : ''}`;
      const closeXiBtn = banner.querySelector('#close-xi-btn');
      if (closeXiBtn) closeXiBtn.onclick = async () => {
        if (!await askConfirm('Reveal all Playing XIs?', 'Submissions will close and any missing eligible teams will be marked Not Submitted.', 'Reveal XIs', true)) return;
        try { const res = await api('/rooms/' + room.code + '/xi/close', { token: session.token }); room = res.room; renderRoom(); }
        catch (e) { notify(e.message); }
      };
    } else if (room.phase === 'trading') {
      const isHost = me.id === room.hostId;
      const readyCount = room.teams.filter(t => t.squadCount >= 20).length;
      banner.innerHTML = `<div><span class="set-pill">Trade Window</span> <strong style="margin-left:8px">Discuss &amp; Confirm Trades</strong> <span class="sub">· ${readyCount}/${room.teams.length} teams at 20–25 players · ${room.trading?.freeAgents?.length || 0} free agents</span></div>
        ${isHost ? `<button class="danger-btn" id="close-trading-btn" type="button">Close trading</button>` : ''}`;
      const closeBtn = banner.querySelector('#close-trading-btn');
      if (closeBtn) closeBtn.onclick = async () => {
        if (!await askConfirm('Close trading?', 'Teams with fewer than 20 players will be disqualified from Playing XI selection.', 'Close trading', true)) return;
        try { const res = await api('/rooms/' + room.code + '/trading/close', { token: session.token }); room = res.room; renderRoom(); }
        catch (e) { notify(e.message); }
      };
    } else if (room.phase === 'unsold') {
      hideEclipse();
      sticky.className = 'sticky-auction tier-1';
      sticky.innerHTML = `<div class="auction-top"><span class="set-pill">Unsold Auction · Round ${a.unsoldRound + 1} of 2</span><span class="timer-pill paused" id="timer-pill">Nominating</span></div>
        <h2>Nominate unsold players</h2>
        <p class="sub">${a.unsoldCount} players in the unsold pool · ${new Set(a.nominations.map(n => n.playerId)).size} nominated.</p>`;
    } else if (a.status === 'gap' && a.lastResult) {
      const r = a.lastResult;
      const isSold = r.type === 'sold';
      const isMega = isSold && r.priceL > 2000;
      const isGold = isSold && !isMega && r.priceL >= 1000;

      if (isMega) {
        const ec = ensureEclipse();
        const confettiColors = ['#F5D061', '#fff3c4', '#d4af37', '#f87171', teamColor(r.team)];
        const confetti = Array.from({ length: 28 }, (_, i) => {
          const left = ((i * 37) % 100);
          const delay = ((i % 7) * 0.06).toFixed(2);
          const col = confettiColors[i % confettiColors.length];
          return `<span class="eclipse-confetti" style="left:${left}%;background:${col};animation-delay:${0.66 + Number(delay)}s"></span>`;
        }).join('');
        ec.className = 'eclipse-overlay camera-jolt';
        ec.innerHTML = `<div class="eclipse-beams"></div><div class="eclipse-dim"></div><div class="eclipse-shockwave"></div>${confetti}
          <div class="eclipse-inner">
            <div class="eclipse-crest">${crownSvg}<span>Blockbuster Signing</span></div>
            <svg class="eclipse-gavel" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m14.7 3.3 6 6a1 1 0 0 1 0 1.4l-2.3 2.3a1 1 0 0 1-1.4 0l-.6-.6-3.1 3.1 3.6 3.6a1.5 1.5 0 0 1-2.1 2.1l-3.6-3.6-2.4 2.4a1 1 0 0 1-1.4 0L5.1 17.7a1 1 0 0 1 0-1.4l2.4-2.4-1.2-1.2a1 1 0 0 1 0-1.4l2.3-2.3a1 1 0 0 1 1.4 0l.6.6 3.1-3.1-.6-.6a1 1 0 0 1 0-1.4l1.6-1.2z"/></svg>
            <h2 class="eclipse-player">${escape(r.playerName)}</h2>
            <div class="eclipse-price">${formatL(r.priceL)}</div>
            <p class="sub" style="color:#f8edd2;font-size:18px">Sold to <strong>${teamLabel(r.team)}</strong></p>
            <div><span class="outcome-stamp mega">Blockbuster Signing!</span></div>
          </div>`;
        sticky.className = 'sticky-auction tier-1';
        sticky.innerHTML = `<div class="auction-top"><span class="live-dot">Live Auction</span><span>Player ${a.index} / ${a.total}</span><span class="timer-pill paused" id="timer-pill">Next…</span></div>
          <div class="outcome-card blockbuster"><h2>${escape(r.playerName)}</h2><p class="sub">Sold to <strong>${teamLabel(r.team)}</strong> for <strong>${formatL(r.priceL)}</strong></p></div>`;
      } else {
        hideEclipse();
        if (isGold) {
          const streamers = Array.from({ length: 12 }, (_, i) => {
            const ang = (i / 12) * Math.PI * 2;
            const tx = `${Math.round(Math.cos(ang) * 115)}px`;
            const ty = `${Math.round(Math.sin(ang) * 75)}px`;
            return `<span class="streamer" style="--tx:${tx};--ty:${ty};--team-color:${i % 2 ? teamColor(r.team) : '#F5D061'}"></span>`;
          }).join('');
          sticky.className = 'sticky-auction tier-2';
          sticky.style.setProperty('--team-color', teamColor(r.team));
          sticky.innerHTML = `<div class="mega-ribbon">Mega Signing</div>
            <div class="outcome-card tier-2-sold">${streamers}
              <div class="outcome-visual">${gavelSvg}<div class="impact-ring"></div></div>
              <div><span class="outcome-stamp gold">Sold!</span></div>
              <h2 style="margin:4px 0 6px">${escape(r.playerName)}</h2>
              <p class="sub" style="font-size:16px">Sold to <strong>${teamLabel(r.team)}</strong> for <strong>${formatL(r.priceL)}</strong></p>
            </div>`;
        } else if (isSold) {
          sticky.className = 'sticky-auction tier-1';
          sticky.innerHTML = `<div class="auction-top"><span class="live-dot">${a.unsoldRound ? `Unsold Round ${a.unsoldRound}/2` : 'Live Auction'}</span><span>Player ${a.index} / ${a.total}</span><span class="timer-pill paused" id="timer-pill">Next…</span></div>
            <div class="outcome-card tier-1-sold">
              <span class="outcome-stamp sold">Sold</span>
              <h2 style="margin:0 0 6px">${escape(r.playerName)}</h2>
              <p class="sub" style="font-size:15px">Sold to <strong>${teamLabel(r.team)}</strong> for <strong>${formatL(r.priceL)}</strong></p>
            </div>`;
        } else {
          sticky.className = 'sticky-auction tier-1';
          sticky.innerHTML = `<div class="auction-top"><span class="live-dot">${a.unsoldRound ? `Unsold Round ${a.unsoldRound}/2` : 'Live Auction'}</span><span>Player ${a.index} / ${a.total}</span><span class="timer-pill paused" id="timer-pill">Next…</span></div>
            <div class="outcome-card unsold-calm">
              <div><span class="outcome-stamp unsold">Unsold</span></div>
              <h2 style="margin:4px 0 6px">${escape(r.playerName)}</h2>
              <p class="sub">No bids received — moved to unsold pool</p>
            </div>`;
        }
      }
    } else if (a.currentPlayer) {
      const p = a.currentPlayer;
      const minL = a.nextMinBidL;
      const q5 = 500;
      const q10 = 1000;
      const canBidBase = !pendingBid && a.status === 'bidding' && (Date.now() + clockOffset) < a.deadlineAt && myTeam && myTeam.squadCount < 25 && a.leadingTeam !== myTeam.name;
      const canMin = canBidBase && minL <= MAX_BID_L && minL <= myTeam.purseL;
      const can5 = canBidBase && q5 >= minL && q5 <= MAX_BID_L && q5 <= myTeam.purseL;
      const can10 = canBidBase && q10 >= minL && q10 <= MAX_BID_L && q10 <= myTeam.purseL;
      const isLegend = String(p.status).toLowerCase() === 'retired';
      const setShort = String(p.setName || '').replace(/^Set\s+\d+\s*[–-]\s*/i, '');
      const tier = a.currentBidL >= 2000 ? 3 : a.currentBidL >= 1000 ? 2 : 1;
      const bidToken = `${a.index}:${a.bidCount}`;
      const isNewBid = lastBidSeen !== null && lastBidSeen !== bidToken && a.bidCount > 0;
      lastBidSeen = bidToken;
      const leadColor = teamColor(a.leadingTeam);

      // Full-screen Blockbuster overlay is reserved strictly for SOLD at ₹20 Cr+
      hideEclipse();

      sticky.className = `sticky-auction tier-${tier >= 2 ? '2' : '1'}${tier === 1 && isNewBid ? ' bid-flash' : ''}`;
      sticky.style.setProperty('--team-color', leadColor);
      const embers = tier >= 2 ? Array.from({ length: 10 }, (_, i) =>
        `<span class="ember" style="left:${(i * 10 + 4) % 95}%;animation-delay:${(i * 0.24).toFixed(2)}s"></span>`
      ).join('') : '';

      const bannerHtml = tier === 3
        ? `<div class="embers-layer">${embers}</div><div class="mega-ribbon blockbuster-ribbon">Blockbuster Signing</div>`
        : tier === 2
          ? `<div class="embers-layer">${embers}</div><div class="mega-ribbon">Mega Signing</div>`
          : '';

      sticky.innerHTML = `${bannerHtml}
      <div class="auction-top">
        <span class="live-dot ${a.status === 'paused' ? 'paused' : ''}">${a.status === 'paused' ? 'Paused' : a.unsoldRound ? `Unsold Round ${a.unsoldRound}/2` : 'Live Auction'}</span>
        <span>${escape(setShort || p.setName)}</span>
        <span>${a.index + 1} / ${a.total} Players</span>
      </div>
      <div class="player-title-row">
        <h2>${escape(p.name)}</h2>
        <span class="status-tag ${isLegend ? 'legend' : 'active'}" title="${isLegend ? 'Legend (Retired)' : 'Active'}">${isLegend ? 'L' : 'A'}</span>
      </div>
      <div class="player-meta">
        <span class="chip">${teamFlag(p.country)}${escape(p.country)}</span>
        <span class="chip">${escape(p.role)}</span>
        ${p.battingPosRange ? `<span class="chip">Pos ${escape(p.battingPosRange)}</span>` : ''}
        ${p.battingStyle ? `<span class="chip">${escape(p.battingStyle)}</span>` : ''}
        ${p.bowlingStyle ? `<span class="chip">${escape(p.bowlingStyle)}</span>` : ''}
      </div>
      <p class="sub" style="margin-top:8px">${myTeam ? `Your purse: <strong>${formatL(myTeam.purseL)}</strong> (${myTeam.squadCount}/25)` : 'Spectating'}</p>
      <div class="bid-split-row">
        <div class="${tier === 2 ? `t2-ripple${isNewBid ? ' active' : ''}` : ''}">
          <span class="label">${a.currentBidL ? 'Current bid' : 'Opening bid'}</span>
          <div class="bid-amount${isNewBid ? (tier === 2 ? ' t2-bounce' : ' t1-slide') : ''}">${formatL(a.currentBidL || p.basePriceL)}</div>
          <span class="sub">${a.leadingTeam ? `Leading: <strong>${teamFlag(a.leadingTeam)}${escape(a.leadingMemberName || a.leadingTeam)}</strong>` : 'No bids yet'}</span>
        </div>
        <div class="time-col">
          <span class="label">Time to bid</span>
          <span class="timer-pill" id="timer-pill"></span>
        </div>
      </div>
      ${tier === 1 && a.leadingTeam ? `<div class="tier-1-wipe"><div class="tier-1-wipe-fill"></div></div>` : ''}
      ${myTeam && myTeam.squadCount < 25 ? `<div class="bid-actions">
        <button class="bid-btn" id="bid-min" ${canMin ? '' : 'disabled'}>${paddleIcon}<span>Bid ${formatL(minL)}</span></button>
        <button class="bid-btn secondary" id="bid-5" ${can5 ? '' : 'disabled'}>₹5 Cr</button>
        <button class="bid-btn secondary" id="bid-10" ${can10 ? '' : 'disabled'}>₹10 Cr</button>
      </div>` : myTeam ? `<p class="sub" style="margin-top:12px">Your squad has reached 25 players.</p>` : ''}
      <div class="timer-bar" aria-hidden="true"><div class="timer-bar-fill" id="timer-bar-fill"></div></div>`;

      const bind = (id, amt) => { const el = document.querySelector(id); if (el) el.onclick = () => submitBid(amt, el); };
      bind('#bid-min', minL); bind('#bid-5', q5); bind('#bid-10', q10);

      const mBar = document.querySelector('#mobile-sticky');
      if (mBar) {
        mBar.innerHTML = `<div class="mobile-sticky-info">
          <strong>${escape(p.name)}</strong>
          <span>${formatL(a.currentBidL || p.basePriceL)} · <span id="m-timer"></span></span>
        </div>
        ${myTeam && myTeam.squadCount < 25 ? `<button class="bid-btn" id="m-bid-min" style="flex:0 0 auto" ${canMin ? '' : 'disabled'}>${paddleIcon}<span>Bid ${formatL(minL)}</span></button>` : ''}`;
        bind('#m-bid-min', minL);
      }
    }
  }
  updateTimerDisplay();

  renderUnsoldPanel(me);
  renderTradingPanel(me);
  renderXIPanel(me);
  if (activeTab === 'squads' && changed('squads-tab', [room.phase, room.teams, room.members, room.hostId, a.activity, a.leadingTeam, squadsQuery, activityQuery])) renderSquadsList();
  if (activeTab === 'players' && changed('players-tab', [a.index, a.sales.length, a.unsold.length, playerFilter])) renderPlayersResults();
  if (activeTab === 'chat') { seenChatCount = (room.chat || []).length; saveSeenCounts(); renderMainChat(); }
  updateChatBadge();
}
function updateChatBadge() {
  loadSeenCounts();
  const btn = document.querySelector('#chat-tab-btn');
  if (btn) {
    const total = (room?.chat || []).length;
    const unread = activeTab === 'chat' ? 0 : Math.max(0, total - seenChatCount);
    const label = room?.phase === 'trading' ? 'Trade' : 'Chat';
    btn.innerHTML = unread ? `${label}<span class="notif-badge">${unread}</span>` : label;
  }
  const phaseBtn = document.querySelector('#phase-tab-btn');
  if (phaseBtn && room?.phase === 'trading' && room.trading?.privateChats) {
    const viewingTrading = activeTab === 'auction';
    if (viewingTrading && tradePartner) {
      const len = (room.trading.privateChats[tradePartner] || []).length;
      if (seenPrivateCounts[tradePartner] !== len) {
        seenPrivateCounts[tradePartner] = len;
        saveSeenCounts();
      }
    }
    let unreadPrivate = 0;
    for (const [team, msgs] of Object.entries(room.trading.privateChats)) {
      const seen = seenPrivateCounts[team] || 0;
      if (msgs.length > seen) unreadPrivate += msgs.length - seen;
    }
    phaseBtn.innerHTML = unreadPrivate ? `Private chat<span class="notif-badge">${unreadPrivate}</span>` : 'Private chat';
  }
}
function renderBubbles(msgs, myId) {
  if (!msgs.length) return '<p class="sub" style="margin:auto;text-align:center">No messages yet.</p>';
  let prevSender = null;
  return msgs.map(m => {
    if (m.type === 'system') { prevSender = null; return `<div class="chat-bubble system">${escape(m.text)}</div>`; }
    const mine = m.senderId === myId;
    const showSender = !mine && m.senderId !== prevSender;
    prevSender = m.senderId;
    return `<div class="chat-bubble ${mine ? 'mine' : 'theirs'}">${showSender ? `<span class="sender">${escape(m.senderName)}${m.team ? ` · ${escape(m.team)}` : ''}</span>` : ''}${escape(m.text)}</div>`;
  }).join('');
}
function renderMainChat() {
  const box = document.querySelector('#main-chat-box');
  if (!box) return;
  const msgs = room?.chat || [];
  if (!changed('main-chat', msgs)) return;
  smartChatUpdate(box, renderBubbles(msgs, session?.memberId));
}
function renderTradingPanel(me) {
  const panel = document.querySelector('#trading-panel');
  const mainChatSplit = document.querySelector('#main-chat-split');
  const mainTradeResizer = document.querySelector('#main-trade-resizer');
  const agreeSlot = document.querySelector('#trade-agreement-slot');
  if (!panel) return;
  const inTrading = room.phase === 'trading' && Boolean(room.trading);
  if (mainChatSplit) mainChatSplit.classList.toggle('full-pane', !inTrading);
  if (mainTradeResizer) mainTradeResizer.classList.toggle('hidden', !inTrading);
  if (agreeSlot) agreeSlot.classList.toggle('hidden', !inTrading);
  if (!inTrading) { panel.classList.add('hidden'); return; }
  panel.classList.remove('hidden');
  const otherTeams = room.teams.filter(t => t.name !== me.team).map(t => t.name);
  if (!tradePartner || !otherTeams.includes(tradePartner)) tradePartner = otherTeams[0] || '';

  if (!panel.querySelector('#trade-shell')) {
    panel.innerHTML = `<div id="trade-shell">
      ${me.team && otherTeams.length ? `<div class="card" style="margin-bottom:18px">
        <div class="auction-top">
          <h3>Private Chat · <span id="pchat-partner"></span></h3>
          <label style="display:flex;align-items:center;gap:8px">Member
            <select id="trade-partner" style="width:auto;min-height:38px"></select>
          </label>
        </div>
        <div class="chat-box" id="private-chat-box"></div>
        <form class="chat-form" id="private-chat-form">
          <input id="private-chat-input" maxlength="160" placeholder="Discuss trade privately…" required autocomplete="off">
          <button class="primary" type="submit">Send</button>
        </form>
      </div>` : `<div class="card" style="margin-bottom:18px"><h3>Private Chat</h3><p class="sub">Spectators can follow completed trades in the <strong>Main Chat</strong> tab and browse squads in <strong>Squads</strong>.</p></div>`}
      <div class="card" style="margin-bottom:18px">
        <h3>Free Agent Pool (<span id="fa-count">0</span>)</h3>
        <p class="sub" style="margin-bottom:10px">Only players released by teams appear here. Any team under 25 players can claim one.</p>
        <input id="fa-search" placeholder="Search free agents…" value="${escape(faQuery)}" style="margin-bottom:10px">
        <div id="fa-list" class="sales-list" style="max-height:240px;overflow-y:auto"></div>
      </div>
    </div>`;

    const sel = panel.querySelector('#trade-partner');
    if (sel) sel.onchange = e => { tradePartner = e.target.value; receiveIds.clear(); renderTradingDynamic(me); };
    const faS = panel.querySelector('#fa-search');
    if (faS) faS.oninput = e => { faQuery = e.target.value; renderTradingDynamic(me); };
    const pForm = panel.querySelector('#private-chat-form');
    if (pForm) pForm.onsubmit = async e => {
      e.preventDefault();
      const input = panel.querySelector('#private-chat-input');
      const text = input.value.trim();
      if (!text || !tradePartner) return;
      try {
        const res = await api('/rooms/' + room.code + '/trading/chat', { token: session.token, targetTeam: tradePartner, text });
        input.value = ''; room = res.room; renderRoom();
      } catch (err) { notify(err.message); }
    };
  }

  if (agreeSlot && !agreeSlot.querySelector('#trade-agree-card')) {
    agreeSlot.innerHTML = me.team && otherTeams.length ? `<div class="card" id="trade-agree-card">
      <div class="auction-top">
        <h3>Trade Agreement &amp; Proposal</h3>
        <label style="display:flex;align-items:center;gap:8px">Partner
          <select id="agree-partner" style="width:auto;min-height:38px"></select>
        </label>
      </div>
      <p class="sub" style="margin-bottom:8px">Search and pick players for each side, then propose and confirm.</p>
      <div class="compact-pickers">
        <div>
          <input id="trade-search-a" placeholder="Search your squad…" value="${escape(tradeSearchA)}" style="margin-bottom:6px">
          <select id="pick-give"></select>
          <div class="pill-list" id="give-pills"></div>
        </div>
        <div>
          <input id="trade-search-b" placeholder="Search partner squad…" value="${escape(tradeSearchB)}" style="margin-bottom:6px">
          <select id="pick-receive"></select>
          <div class="pill-list" id="receive-pills"></div>
        </div>
      </div>
      <div id="proposal-summary"></div>
      <div class="actions" id="trade-actions"></div>
    </div>` : `<div class="card" id="trade-agree-card"><h3>Trade Proposals</h3><p class="sub">Spectators can follow completed trades in Main Chat.</p></div>`;

    const aSel = agreeSlot.querySelector('#agree-partner');
    if (aSel) aSel.onchange = e => { tradePartner = e.target.value; receiveIds.clear(); renderTradingDynamic(me); };
    const sA = agreeSlot.querySelector('#trade-search-a');
    if (sA) sA.oninput = e => { tradeSearchA = e.target.value; renderTradingDynamic(me); };
    const sB = agreeSlot.querySelector('#trade-search-b');
    if (sB) sB.oninput = e => { tradeSearchB = e.target.value; renderTradingDynamic(me); };
    const pickG = agreeSlot.querySelector('#pick-give');
    if (pickG) pickG.onchange = e => { if (e.target.value) { giveIds.add(e.target.value); e.target.value = ''; renderTradingDynamic(me); } };
    const pickR = agreeSlot.querySelector('#pick-receive');
    if (pickR) pickR.onchange = e => { if (e.target.value) { receiveIds.add(e.target.value); e.target.value = ''; renderTradingDynamic(me); } };
  }

  const partnerOpts = otherTeams.map(t => {
    const m = room.members.find(mem => mem.team === t);
    const pMsgs = (room.trading?.privateChats || {})[t] || [];
    const unread = (activeTab === 'auction' && t === tradePartner) ? 0 : Math.max(0, pMsgs.length - (seenPrivateCounts[t] || 0));
    return `<option value="${escape(t)}"${t === tradePartner ? ' selected' : ''}>${escape(t)}${m ? ` (${escape(m.name)})` : ''}${unread ? ` (${unread} new)` : ''}</option>`;
  }).join('');
  const sel = panel.querySelector('#trade-partner');
  if (sel) sel.innerHTML = partnerOpts;
  const aSel = agreeSlot?.querySelector('#agree-partner');
  if (aSel) aSel.innerHTML = otherTeams.map(t => {
    const m = room.members.find(mem => mem.team === t);
    return `<option value="${escape(t)}"${t === tradePartner ? ' selected' : ''}>${escape(t)}${m ? ` (${escape(m.name)})` : ''}</option>`;
  }).join('');
  renderTradingDynamic(me);
}
function renderTradingDynamic(me) {
  const panel = document.querySelector('#trading-panel');
  const agreeSlot = document.querySelector('#trade-agreement-slot');
  if (!panel || room.phase !== 'trading' || !room.trading) return;
  const myTeam = room.teams.find(t => t.name === me.team);
  const partner = room.teams.find(t => t.name === tradePartner);

  if (myTeam && partner && agreeSlot) {
    const partnerMember = room.members.find(m => m.team === partner.name);
    panel.querySelector('#pchat-partner').textContent = partnerMember ? `${partnerMember.name} (${partner.name})` : partner.name;

    const qA = tradeSearchA.trim().toLowerCase();
    const qB = tradeSearchB.trim().toLowerCase();
    const pickG = agreeSlot.querySelector('#pick-give');
    if (pickG) {
      const availG = myTeam.squad.filter(p => !giveIds.has(p.id) && (!qA || p.name.toLowerCase().includes(qA) || p.role.toLowerCase().includes(qA)));
      pickG.innerHTML = `<option value="">+ Give from ${escape(myTeam.name)} (${availG.length})…</option>` +
        availG.map(p => `<option value="${escape(p.id)}">${escape(p.name)} (${escape(p.role)})</option>`).join('');
    }
    const pickR = agreeSlot.querySelector('#pick-receive');
    if (pickR) {
      const availR = partner.squad.filter(p => !receiveIds.has(p.id) && (!qB || p.name.toLowerCase().includes(qB) || p.role.toLowerCase().includes(qB)));
      pickR.innerHTML = `<option value="">+ Receive from ${escape(partner.name)} (${availR.length})…</option>` +
        availR.map(p => `<option value="${escape(p.id)}">${escape(p.name)} (${escape(p.role)})</option>`).join('');
    }

    const mySelected = myTeam.squad.filter(p => giveIds.has(p.id));
    const theirSelected = partner.squad.filter(p => receiveIds.has(p.id));
    agreeSlot.querySelector('#give-pills').innerHTML = mySelected.map(p => `<button class="pill-remove" data-g="${escape(p.id)}" type="button">${escape(p.name)} ×</button>`).join('') || '<span class="sub">No outgoing</span>';
    agreeSlot.querySelector('#receive-pills').innerHTML = theirSelected.map(p => `<button class="pill-remove" data-r="${escape(p.id)}" type="button">${escape(p.name)} ×</button>`).join('') || '<span class="sub">No incoming</span>';
    agreeSlot.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { giveIds.delete(b.dataset.g); renderTradingDynamic(me); });
    agreeSlot.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { receiveIds.delete(b.dataset.r); renderTradingDynamic(me); });

    const prop = (room.trading.proposals || []).find(pr => (pr.teamA === myTeam.name && pr.teamB === partner.name) || (pr.teamB === myTeam.name && pr.teamA === partner.name));
    const isA = prop && prop.teamA === myTeam.name;
    const iConfirmed = prop ? (isA ? prop.confirmedA : prop.confirmedB) : false;
    const theyConfirmed = prop ? (isA ? prop.confirmedB : prop.confirmedA) : false;
    const listItems = (teamObj, ids) => ids.length
      ? `<ul>${ids.map(id => `<li>${escape(teamObj.squad.find(p => p.id === id)?.name || id)}</li>`).join('')}</ul>`
      : `<p class="sub" style="margin-top:4px">None</p>`;

    const propBox = agreeSlot.querySelector('#proposal-summary');
    if (propBox) {
      if (prop) {
        const myGiveIds = isA ? prop.fromAIds : prop.fromBIds;
        const theirGiveIds = isA ? prop.fromBIds : prop.fromAIds;
        propBox.innerHTML = `<div class="proposal-grid">
          <div class="proposal-col">
            <strong style="font-size:13px">${escape(myTeam.name)} gives</strong>
            ${listItems(myTeam, myGiveIds)}
          </div>
          <div class="proposal-col">
            <strong style="font-size:13px">${escape(partner.name)} gives</strong>
            ${listItems(partner, theirGiveIds)}
          </div>
        </div>
        <p class="sub" style="margin-bottom:8px">Updated by <strong>${escape(prop.updatedBy)}</strong>${theyConfirmed ? ` · <strong>${escape(partner.name)}</strong> confirmed` : ''}</p>`;
      } else {
        propBox.innerHTML = '';
      }
    }

    const actEl = agreeSlot.querySelector('#trade-actions');
    actEl.innerHTML = `<button class="primary" id="propose-trade-btn" type="button" ${giveIds.size + receiveIds.size === 0 ? 'disabled' : ''}>${prop ? 'Update trade' : 'Propose trade'}</button>
      ${prop ? `<button class="text-button" id="confirm-trade-btn" type="button" ${iConfirmed ? 'disabled' : ''}>${iConfirmed ? 'Confirmed ✓ (waiting)' : 'Confirm trade'}</button>` : ''}`;
    actEl.querySelector('#propose-trade-btn').onclick = async () => {
      try {
        const res = await api('/rooms/' + room.code + '/trading/propose', { token: session.token, targetTeam: partner.name, giveIds: [...giveIds], receiveIds: [...receiveIds] });
        room = res.room; renderRoom(); notify('Trade proposal sent.');
      } catch (e) { notify(e.message); }
    };
    const cBtn = actEl.querySelector('#confirm-trade-btn');
    if (cBtn) cBtn.onclick = async () => {
      try {
        const res = await api('/rooms/' + room.code + '/trading/confirm', { token: session.token, targetTeam: partner.name });
        giveIds.clear(); receiveIds.clear(); room = res.room; renderRoom();
      } catch (e) { notify(e.message); }
    };

    const pBox = panel.querySelector('#private-chat-box');
    const pMsgs = (room.trading.privateChats || {})[partner.name] || [];
    if (activeTab === 'auction' && seenPrivateCounts[partner.name] !== pMsgs.length) {
      seenPrivateCounts[partner.name] = pMsgs.length;
      saveSeenCounts();
    }
    if (changed('pchat-active', [partner.name, pMsgs])) {
      smartChatUpdate(pBox, renderBubbles(pMsgs, session?.memberId));
    }
  }

  const fa = room.trading.freeAgents || [];
  panel.querySelector('#fa-count').textContent = fa.length;
  const qF = faQuery.trim().toLowerCase();
  const faItems = fa.filter(p => !qF || p.name.toLowerCase().includes(qF) || p.country.toLowerCase().includes(qF));
  const canClaim = myTeam && myTeam.squadCount < 25;
  keepScroll(panel.querySelector('#fa-list'), () => {
    panel.querySelector('#fa-list').innerHTML = faItems.slice(0, 60).map(p => `<div class="player-row">
      <span><strong>${escape(p.name)}</strong> (${escape(p.country)} · ${escape(p.role)})</span>
      ${myTeam ? `<button class="text-button claim-fa" data-id="${escape(p.id)}" ${canClaim ? '' : 'disabled'}>Claim</button>` : ''}
    </div>`).join('') || '<p class="sub">No matching free agents.</p>';
    panel.querySelectorAll('.claim-fa').forEach(b => b.onclick = async () => {
      try { const res = await api('/rooms/' + room.code + '/trading/claim', { token: session.token, playerId: b.dataset.id }); room = res.room; renderRoom(); }
      catch (e) { notify(e.message); }
    });
  });
}
function renderXIPanel(me) {
  const panel = document.querySelector('#xi-panel');
  if (!panel) return;
  if (!['xi', 'complete'].includes(room.phase) || !room.xi) { panel.classList.add('hidden'); return; }
  panel.classList.remove('hidden');

  if (room.phase === 'complete' && room.xi.revealed) {
    if (!changed('xi-revealed', room.xi.revealed)) return;
    panel.innerHTML = `<div class="teams-grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr));margin-bottom:18px">
      ${room.xi.revealed.map(entry => {
        const xi = entry.xi;
        const wk = xi ? xi.players.find(p => p.role === 'Wicketkeeper')?.name : null;
        const cap = xi ? xi.players.find(p => p.id === xi.captainId)?.name : null;
        const vc = xi ? xi.players.find(p => p.id === xi.viceCaptainId)?.name : null;
        return `<div class="card">
          <div class="auction-top"><div><h3>${escape(entry.team)}</h3><p class="sub">${escape(entry.memberName)}</p></div>
          <span class="badge ${entry.status === 'Submitted' ? 'ready' : 'warn'}">${escape(entry.status)}</span></div>
          ${xi ? `<p class="sub" style="margin-bottom:10px">C: <strong>${escape(cap)}</strong> · VC: <strong>${escape(vc)}</strong> · WK: <strong>${escape(wk)}</strong></p>
            <ol class="steps" style="margin-top:0;gap:6px">${xi.players.map((p, idx) => `<li style="justify-content:space-between">
              <span><strong>${idx + 1}.</strong> ${escape(p.name)} <span class="sub">(${escape(p.role)})</span></span>
              <span>${p.id === xi.captainId ? '<span class="badge">C</span>' : ''}${p.id === xi.viceCaptainId ? '<span class="badge">VC</span>' : ''}</span>
            </li>`).join('')}</ol>` : `<p class="sub">${entry.disqualified ? 'Fewer than 20 players in final squad.' : 'No Playing XI submitted.'}</p>`}
        </div>`;
      }).join('')}
    </div>`;
    return;
  }

  const myTeam = me.team ? room.teams.find(t => t.name === me.team) : null;
  if (!xiLoadedSub && room.xi.mySubmission) {
    xiDraftIds = [...room.xi.mySubmission.playerIds];
    xiCaptain = room.xi.mySubmission.captainId;
    xiVice = room.xi.mySubmission.viceCaptainId;
    xiLoadedSub = true;
  }

  if (!panel.querySelector('#xi-builder-shell')) {
    panel.innerHTML = `<div id="xi-builder-shell" class="card" style="margin-bottom:18px">
      <div class="auction-top"><h3>Playing XI Builder</h3><span class="sub" id="xi-sub-status"></span></div>
      <div id="xi-body"></div>
    </div>`;
  }
  const subStatus = panel.querySelector('#xi-sub-status');
  const submitted = new Set(room.xi.submittedTeams || []);
  subStatus.textContent = room.teams.map(t => `${t.name}: ${t.disqualified ? 'Disqualified' : submitted.has(t.name) ? 'Submitted' : 'Pending'}`).join(' · ');

  const body = panel.querySelector('#xi-body');
  if (!myTeam || myTeam.disqualified) {
    body.innerHTML = `<p class="sub">${myTeam?.disqualified ? 'Your team has fewer than 20 players and is disqualified from Playing XI selection.' : 'Spectating Playing XI selection.'}</p>`;
    return;
  }

  if (!body.querySelector('#xi-search')) {
    body.innerHTML = `<div class="trade-grid">
      <div>
        <strong>Your Squad (${myTeam.squad.length})</strong>
        <input id="xi-search" placeholder="Search your squad…" value="${escape(xiSearch)}" style="margin:8px 0">
        <div id="xi-squad-list" class="sales-list" style="max-height:380px;overflow-y:auto"></div>
      </div>
      <div>
        <div class="auction-top" style="margin-bottom:6px"><strong>Selected XI</strong><span class="sub" id="xi-counters"></span></div>
        <div id="xi-selected-list" class="sales-list" style="max-height:380px;overflow-y:auto"></div>
        <button class="primary full" id="xi-submit-btn" type="button" style="margin-top:12px">Submit Playing XI</button>
      </div>
    </div>`;
    body.querySelector('#xi-search').oninput = e => { xiSearch = e.target.value; renderXIDynamic(myTeam); };
    body.querySelector('#xi-submit-btn').onclick = async () => {
      try {
        const res = await api('/rooms/' + room.code + '/xi/submit', { token: session.token, playerIds: xiDraftIds, captainId: xiCaptain, viceCaptainId: xiVice });
        room = res.room; renderRoom(); notify('Playing XI submitted.');
      } catch (e) { notify(e.message); }
    };
  }
  renderXIDynamic(myTeam);
}
function renderXIDynamic(myTeam) {
  const body = document.querySelector('#xi-body');
  if (!body) return;
  const squadMap = new Map(myTeam.squad.map(p => [p.id, p]));
  xiDraftIds = xiDraftIds.filter(id => squadMap.has(id));
  const selectedSet = new Set(xiDraftIds);
  if (!selectedSet.has(xiCaptain)) xiCaptain = '';
  if (!selectedSet.has(xiVice)) xiVice = '';

  const q = xiSearch.trim().toLowerCase();
  const squadList = body.querySelector('#xi-squad-list');
  keepScroll(squadList, () => {
    squadList.innerHTML = myTeam.squad.filter(p => !q || p.name.toLowerCase().includes(q) || p.role.toLowerCase().includes(q)).map(p => {
      const inXi = selectedSet.has(p.id);
      return `<div class="player-row">
        <span><strong>${escape(p.name)}</strong> <span class="sub">(${escape(p.role)})</span></span>
        <button class="text-button xi-toggle" data-id="${escape(p.id)}" type="button" ${!inXi && xiDraftIds.length >= 11 ? 'disabled' : ''}>${inXi ? 'Remove' : 'Add'}</button>
      </div>`;
    }).join('');
    squadList.querySelectorAll('.xi-toggle').forEach(b => b.onclick = () => {
      const id = b.dataset.id;
      if (selectedSet.has(id)) xiDraftIds = xiDraftIds.filter(x => x !== id);
      else if (xiDraftIds.length < 11) xiDraftIds.push(id);
      renderXIDynamic(myTeam);
    });
  });

  const selectedPlayers = xiDraftIds.map(id => squadMap.get(id));
  const wkCount = selectedPlayers.filter(p => p.role === 'Wicketkeeper').length;
  const bowlCount = selectedPlayers.filter(p => p.role === 'Bowler' || p.role === 'All-rounder').length;
  body.querySelector('#xi-counters').textContent = `${selectedPlayers.length}/11 · WK ${wkCount}/1+ · Bowl ${bowlCount}/5+`;

  const selList = body.querySelector('#xi-selected-list');
  keepScroll(selList, () => {
    selList.innerHTML = selectedPlayers.length ? selectedPlayers.map((p, idx) => `<div class="player-row">
      <span><strong>${idx + 1}.</strong> ${escape(p.name)} <span class="sub">(${escape(p.role)})</span></span>
      <div class="actions">
        <button class="text-button xi-up" data-idx="${idx}" type="button" ${idx === 0 ? 'disabled' : ''}>↑</button>
        <button class="text-button xi-dn" data-idx="${idx}" type="button" ${idx === selectedPlayers.length - 1 ? 'disabled' : ''}>↓</button>
        <button class="text-button xi-c ${xiCaptain === p.id ? 'ready' : ''}" data-id="${escape(p.id)}" type="button" style="${xiCaptain === p.id ? 'background:#10233f;color:#fff' : ''}">C</button>
        <button class="text-button xi-vc" data-id="${escape(p.id)}" type="button" style="${xiVice === p.id ? 'background:#244d80;color:#fff' : ''}">VC</button>
      </div>
    </div>`).join('') : '<p class="sub">Add 11 players from your squad.</p>';
  });

  selList.querySelectorAll('.xi-up').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.idx);
    [xiDraftIds[i - 1], xiDraftIds[i]] = [xiDraftIds[i], xiDraftIds[i - 1]];
    renderXIDynamic(myTeam);
  });
  selList.querySelectorAll('.xi-dn').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.idx);
    [xiDraftIds[i + 1], xiDraftIds[i]] = [xiDraftIds[i], xiDraftIds[i + 1]];
    renderXIDynamic(myTeam);
  });
  selList.querySelectorAll('.xi-c').forEach(b => b.onclick = () => {
    xiCaptain = b.dataset.id;
    if (xiVice === xiCaptain) xiVice = '';
    renderXIDynamic(myTeam);
  });
  selList.querySelectorAll('.xi-vc').forEach(b => b.onclick = () => {
    xiVice = b.dataset.id;
    if (xiCaptain === xiVice) xiCaptain = '';
    renderXIDynamic(myTeam);
  });

  const valid = selectedPlayers.length === 11 && wkCount >= 1 && bowlCount >= 5 && xiCaptain && xiVice && xiCaptain !== xiVice;
  const subBtn = body.querySelector('#xi-submit-btn');
  subBtn.disabled = !valid;
  subBtn.textContent = room.xi.mySubmission ? 'Update Playing XI' : 'Submit Playing XI';
}
function renderUnsoldPanel(me) {
  const panel = document.querySelector('#unsold-panel');
  if (!panel) return;
  const a = room.auction;
  if (room.phase !== 'unsold') { panel.classList.add('hidden'); return; }
  panel.classList.remove('hidden');
  const isHost = me.id === room.hostId;
  const uniqueNominated = new Set(a.nominations.map(n => n.playerId));
  if (!panel.querySelector('#unsold-search') || changed('unsold-host', isHost)) {
    panel.innerHTML = `<div class="card" style="margin-bottom:18px">
      <div class="auction-top"><div><h3>Unsold Pool (${a.unsoldCount})</h3><p class="sub">Select players to nominate for Round ${a.unsoldRound + 1} of 2.</p></div>
      ${isHost ? `<div class="actions"><button class="primary" id="start-unsold">Start Unsold Round</button><button class="text-button" id="skip-unsold">Skip to Trading</button></div>` : ''}</div>
      <input id="unsold-search" placeholder="Search unsold players…" value="${escape(unsoldQuery)}" style="margin-bottom:12px">
      <div id="unsold-list" class="sales-list"></div></div>`;
    panel.querySelector('#unsold-search').oninput = e => { unsoldQuery = e.target.value; renderUnsoldList(me); };
    if (isHost) {
      panel.querySelector('#start-unsold').onclick = async () => {
        try { const res = await api('/rooms/' + room.code + '/unsold/start', { token: session.token }); room = res.room; renderRoom(); }
        catch (e) { notify(e.message); }
      };
      panel.querySelector('#skip-unsold').onclick = async () => {
        if (!await askConfirm('Skip unsold rounds?', 'Skip remaining unsold rounds and move to the Trade Window.', 'Skip to trading')) return;
        try { const res = await api('/rooms/' + room.code + '/unsold/skip', { token: session.token }); room = res.room; renderRoom(); }
        catch (e) { notify(e.message); }
      };
    }
  }
  const startBtn = panel.querySelector('#start-unsold');
  if (startBtn) startBtn.disabled = uniqueNominated.size === 0;
  if (changed('unsold-list', [a.unsold.length, a.nominations, unsoldQuery])) renderUnsoldList(me);
}
function renderUnsoldList(me) {
  const list = document.querySelector('#unsold-list');
  if (!list) return;
  keepScroll(list, () => {
    const a = room.auction;
    const q = unsoldQuery.trim().toLowerCase();
    const items = a.unsold.filter(p => !q || p.name.toLowerCase().includes(q) || p.country.toLowerCase().includes(q));
    list.innerHTML = items.slice(0, 60).map(p => {
      const noms = a.nominations.filter(n => n.playerId === p.id);
      const mine = me.team && noms.some(n => n.team === me.team);
      return `<div class="player-row"><div><strong>${escape(p.name)}</strong> <span class="sub">· ${escape(p.country)} · ${escape(p.role)} · Base ${formatL(p.basePriceL)}</span>
        ${noms.length ? `<div class="sub">Nominated by ${noms.map(n => escape(n.team)).join(', ')}</div>` : ''}</div>
        ${me.team ? `<button class="text-button nom-btn" data-id="${escape(p.id)}">${mine ? 'Nominated ✓' : 'Nominate'}</button>` : ''}</div>`;
    }).join('') || '<p class="sub">No matching unsold players.</p>';
    list.querySelectorAll('.nom-btn').forEach(b => {
      b.onclick = async () => {
        try { const res = await api('/rooms/' + room.code + '/unsold/nominate', { token: session.token, playerId: b.dataset.id }); room = res.room; renderRoom(); }
        catch (e) { notify(e.message); }
      };
    });
  });
}
function renderSquadsList() {
  const container = document.querySelector('#squads-list');
  if (!container) return;
  const me = room.members.find(m => m.id === session.memberId);
  const isHost = me?.id === room.hostId;
  const q = squadsQuery.trim().toLowerCase();
  const filteredTeams = room.teams
    .filter(t => {
      if (!q) return true;
      const member = room.members.find(m => m.team === t.name);
      return t.name.toLowerCase().includes(q) || (member && member.name.toLowerCase().includes(q)) || t.squad.some(p => p.name.toLowerCase().includes(q));
    })
    .sort((a, b) => (a.name === me?.team ? -1 : b.name === me?.team ? 1 : 0));
  container.innerHTML = filteredTeams.length ? filteredTeams.map(t => {
    const member = room.members.find(m => m.team === t.name);
    const matchingPlayers = q ? t.squad.filter(p => p.name.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)) : t.squad;
    const open = expandedSquads.has(t.name) || (q.length > 0 && matchingPlayers.length > 0);
    const needMin = t.squadCount < 20;
    const isLeading = room.phase === 'auction' && room.auction?.leadingTeam === t.name;
    return `<div class="squad-card ${isLeading ? 'leading' : ''}"><div class="squad-head">
      <div><strong>${teamLabel(t.name)}</strong> <span class="sub">· ${member ? `${escape(member.name)}${member.id === room.hostId ? ' (H)' : ''}` : 'Unclaimed'} · Purse ${formatL(t.purseL)}</span>${isLeading ? ' <span class="badge">Leading</span>' : ''}</div>
      <div class="actions">
        <span class="badge ${needMin ? 'warn' : 'ready'}">${t.squadCount}/25 players</span>
        ${isHost && member && member.id !== me.id ? `<button class="text-button rm-member" data-id="${escape(member.id)}" data-name="${escape(member.name)}">Remove</button>` : ''}
        <button class="text-button toggle-squad" data-team="${escape(t.name)}">${open ? 'Hide' : 'View squad'}</button>
      </div></div>
      ${open ? `<div class="sales-list" style="margin-top:12px">${matchingPlayers.length ? matchingPlayers.map(p => `<div class="player-row">
        <span><strong>${escape(p.name)}</strong> (${escape(p.country)} · ${escape(p.role)})</span>
        <div class="actions"><strong>${formatL(p.soldPriceL)}</strong>
        ${room.phase === 'trading' && me?.team === t.name ? `<button class="text-button release-btn" data-id="${escape(p.id)}" data-name="${escape(p.name)}">Release</button>` : ''}
        ${isHost && room.phase !== 'trading' && room.phase !== 'xi' && room.phase !== 'complete' ? `<button class="text-button correct-btn" data-id="${escape(p.id)}" data-name="${escape(p.name)}" data-team="${escape(t.name)}">Correct</button>` : ''}</div>
      </div>`).join('') : '<p class="sub">No players bought yet.</p>'}</div>` : ''}
    </div>`;
  }).join('') : '<p class="sub">No matching teams or players.</p>';

  container.querySelectorAll('.toggle-squad').forEach(b => {
    b.onclick = () => { const t = b.dataset.team; expandedSquads.has(t) ? expandedSquads.delete(t) : expandedSquads.add(t); renderSquadsList(); };
  });
  container.querySelectorAll('.rm-member').forEach(b => {
    b.onclick = async () => {
      if (!await askConfirm(`Remove ${b.dataset.name}?`, 'Their team will reset and its players will return to the unsold pool.', 'Remove member', true)) return;
      try { const res = await api('/rooms/' + room.code + '/members/remove', { token: session.token, memberId: b.dataset.id }); room = res.room; renderRoom(); }
      catch (e) { notify(e.message); }
    };
  });
  container.querySelectorAll('.release-btn').forEach(b => {
    b.onclick = async () => {
      if (!await askConfirm(`Release ${b.dataset.name}?`, 'This player will enter the Free Agent Pool.', 'Release player', true)) return;
      try { const res = await api('/rooms/' + room.code + '/trading/release', { token: session.token, playerId: b.dataset.id }); room = res.room; renderRoom(); }
      catch (e) { notify(e.message); }
    };
  });
  container.querySelectorAll('.correct-btn').forEach(b => {
    b.onclick = async () => {
      const result = await askCorrectSale(b.dataset.name, b.dataset.team, room.teams.map(t => t.name));
      if (!result) return;
      try {
        const res = await api('/rooms/' + room.code + '/auction/correct', { token: session.token, playerId: b.dataset.id, newTeam: result.newTeam, reason: result.reason });
        room = res.room; renderRoom(); notify('Sale corrected.');
      } catch (e) { notify(e.message); }
    };
  });
}
function renderPlayersResults() {
  const container = document.querySelector('#players-results');
  if (!container) return;
  if (!catalogue.length) { container.innerHTML = '<p class="sub">Loading player catalogue…</p>'; return; }
  const soldMap = new Map((room.auction?.sales || []).map(s => [s.playerId, s]));
  const unsoldSet = new Set((room.auction?.unsold || []).map(u => u.id));
  const activeSets = new Set();
  for (const p of catalogue) {
    if (!soldMap.has(p.id) && !unsoldSet.has(p.id)) activeSets.add(p.setNumber);
  }
  const q = playerFilter.q.trim().toLowerCase();
  const bySet = new Map();
  for (const p of catalogue) {
    if ((playerFilter.status === 'All' || playerFilter.status === 'Upcoming') && !activeSets.has(p.setNumber)) continue;
    const sale = soldMap.get(p.id);
    const status = sale ? 'Sold' : unsoldSet.has(p.id) ? 'Unsold' : 'Upcoming';
    if (q && !p.name.toLowerCase().includes(q) && !p.country.toLowerCase().includes(q)) continue;
    if (playerFilter.role !== 'All' && p.role !== playerFilter.role) continue;
    if (playerFilter.status !== 'All' && status !== playerFilter.status) continue;
    if (!bySet.has(p.setNumber)) bySet.set(p.setNumber, { name: p.setName, items: [] });
    bySet.get(p.setNumber).items.push({ p, sale, status });
  }
  const sets = [...bySet.entries()].sort((a, b) => a[0] - b[0]);
  container.innerHTML = sets.length ? sets.map(([num, group]) => {
    const open = expandedSets.has(num) || q.length > 0;
    return `<div class="set-group"><button class="set-header" data-set="${num}" type="button"><span>${escape(group.name)}</span><span>${group.items.length} players ${open ? '▾' : '▸'}</span></button>
      ${open ? `<div class="set-body">${group.items.map(({ p, sale, status }) => `<div class="player-row">
        <div><strong>${escape(p.name)}</strong> <span class="sub">· ${escape(p.country)} · ${escape(p.role)} · Base ${formatL(p.basePriceL)}</span></div>
        <span class="badge ${sale ? 'ready' : status === 'Unsold' ? 'warn' : ''}">${sale ? `${escape(sale.team)} · ${formatL(sale.priceL)}` : status}</span>
      </div>`).join('')}</div>` : ''}</div>`;
  }).join('') : '<p class="sub">No matching players.</p>';
  container.querySelectorAll('.set-header').forEach(b => {
    b.onclick = () => { const n = Number(b.dataset.set); expandedSets.has(n) ? expandedSets.delete(n) : expandedSets.add(n); renderPlayersResults(); };
  });
}
function exitRoom() {
  localStorage.removeItem('cricket-room'); history.replaceState(null, '', '/');
  preview = null; mode = 'create'; home();
}
async function init() {
  document.querySelector('#help-fab').onclick = () => openHelp();
  document.querySelector('#help-close').onclick = () => document.querySelector('#help-dialog').close();
  function openHelp() {
    const dlg = document.querySelector('#help-dialog');
    const body = document.querySelector('#help-body');
    const me = room?.members?.find(m => m.id === session?.memberId);
    const defaultRole = me?.id === room?.hostId ? 'host' : me?.spectator ? 'spectator' : 'member';
    const phaseTips = {
      lobby: 'Click Ready once you are set. Host can start the auction when at least 2 bidding teams are ready.',
      auction: 'Watch the timer and place bids using the Bid button or quick +₹5 Cr / +₹10 Cr jumps. Highest bidder when time hits 0 wins the player.',
      unsold: 'Nominate unsold players you still want. Host starts the Unsold Round (up to 2 rounds) or skips to Trading.',
      trading: 'Use Private chat to negotiate player swaps, propose/confirm trades, or claim Free Agents to reach 20–25 players.',
      xi: 'Pick 11 players from your squad, set your Captain (C) and Vice-Captain (VC), and submit your Playing XI.',
      complete: 'All Playing XIs are revealed! Anyone can copy the summary or export it as a PDF.'
    };
    const nowTip = room ? (phaseTips[room.phase] || phaseTips.auction) : 'Create a room as Host or enter a 6-character code to join as a Team or Spectator.';
    const renderRole = role => {
      const content = role === 'host'
        ? `<div class="help-manual">
            <div class="help-section"><h4>1. Creating &amp; Starting the Room</h4><ul class="rules-list">
              <li>Choose <strong>ODI</strong> or <strong>Test</strong> format and set the starting <strong>Bid timer</strong>.</li>
              <li>You can host as a playing team or select <strong>Spectator</strong> to run the auction without bidding.</li>
              <li>Share the 6-character room code or click <em>Copy invite link</em>. Once at least <strong>2 bidding teams</strong> click Ready, click <strong>Start auction</strong>.</li>
            </ul></div>
            <div class="help-section"><h4>2. Live Auction Controls</h4><ul class="rules-list">
              <li><strong>Pause / Resume:</strong> Freezes or resumes the countdown timer at any time.</li>
              <li><strong>Change Timer:</strong> Adjusts the bid timer (applies from the next bid or next player).</li>
              <li><strong>End Main Auction:</strong> Moves all remaining unauctioned players straight into the Unsold pool.</li>
            </ul></div>
            <div class="help-section"><h4>3. Squads, Corrections &amp; Member Management</h4><ul class="rules-list">
              <li><strong>Correct Sale:</strong> In the <em>Squads</em> tab, click <em>Correct</em> next to any player to reassign them to another team with a reason.</li>
              <li><strong>Remove Member:</strong> Click <em>Remove</em> on a team to remove that member and return their players to the Unsold pool.</li>
            </ul></div>
            <div class="help-section"><h4>4. Advancing Phases &amp; Host Transfer</h4><ul class="rules-list">
              <li><strong>Unsold Phase:</strong> Click <em>Start Unsold Round</em> (after teams nominate players) or <em>Skip to Trading</em>.</li>
              <li><strong>Trading &amp; Playing XI:</strong> Click <em>Close trading</em> when negotiations finish, then <em>Reveal all XIs now</em> once teams submit.</li>
              <li><strong>Host Transfer:</strong> If you leave, all host controls automatically transfer to the next member who joined.</li>
            </ul></div>
          </div>`
        : role === 'spectator'
          ? `<div class="help-manual">
              <div class="help-section"><h4>1. Joining as Spectator</h4><ul class="rules-list">
                <li>Select <strong>Spectator</strong> in the Team dropdown when creating or joining a room.</li>
                <li>Spectators have no purse or squad and cannot place bids or trade players.</li>
              </ul></div>
              <div class="help-section"><h4>2. Watching Live &amp; Exploring</h4><ul class="rules-list">
                <li><strong>Live Stage:</strong> Watch real-time bids, timer countdowns, and ₹10 Cr+ / ₹20 Cr+ celebrations.</li>
                <li><strong>Tabs:</strong> Browse <em>Squads</em> (team purses &amp; rosters), <em>Players</em> (catalogue &amp; sold/unsold status), and <em>Main Chat</em>.</li>
              </ul></div>
              <div class="help-section"><h4>3. Final Playing XI Reveal</h4><ul class="rules-list">
                <li>Once the Host reveals all Playing XIs, you can <strong>Copy all XIs</strong> or export a <strong>PDF</strong> just like any team member.</li>
              </ul></div>
            </div>`
          : `<div class="help-manual">
              <div class="help-section"><h4>1. Lobby &amp; Preparation</h4><ul class="rules-list">
                <li>Claim one of the 8 international teams and click <strong>Ready</strong> when you are set to begin.</li>
                <li>Use <em>Player Catalogue</em> in the header to preview all 252 players and their base prices before the auction starts.</li>
              </ul></div>
              <div class="help-section"><h4>2. Live Bidding Rules</h4><ul class="rules-list">
                <li><strong>Purse &amp; Squad:</strong> You start with <strong>₹120 Cr</strong> and must build a squad of <strong>20–25 players</strong>.</li>
                <li><strong>Increments:</strong> +₹10 L (up to ₹2 Cr), +₹25 L (₹2 Cr – ₹5 Cr), +₹50 L (₹5 Cr+). Quick buttons (+₹5 Cr / +₹10 Cr) are also available.</li>
                <li><strong>Instant Close:</strong> Any bid reaching <strong>₹40 Cr</strong> wins the player immediately.</li>
                <li><strong>Tags:</strong> <strong>L</strong> = Legend (Retired), <strong>A</strong> = Active player.</li>
              </ul></div>
              <div class="help-section"><h4>3. Unsold Pool (Up to 2 Rounds)</h4><ul class="rules-list">
                <li>Search the Unsold list and click <strong>Nominate</strong> on players you still want to bid on before the Host starts the round.</li>
              </ul></div>
              <div class="help-section"><h4>4. Trading Window &amp; Free Agents</h4><ul class="rules-list">
                <li><strong>Private Chat:</strong> Select any team to negotiate 1-on-1. Unread badges show new messages.</li>
                <li><strong>Trade Tab:</strong> Pick players to give and receive, click <em>Propose trade</em>, and both teams must click <em>Confirm trade</em> to complete it.</li>
                <li><strong>Free Pool:</strong> Claim remaining unsold players directly if your squad has fewer than 25 players.</li>
              </ul></div>
              <div class="help-section"><h4>5. Playing XI &amp; Final Reveal</h4><ul class="rules-list">
                <li>Select <strong>11 players</strong> from your squad, assign a <strong>Captain (C)</strong> and <strong>Vice-Captain (VC)</strong>, and click <strong>Submit Playing XI</strong>.</li>
                <li>After the Host reveals all XIs, anyone can copy the summary or save it as a <strong>PDF</strong>.</li>
              </ul></div>
            </div>`;
      body.innerHTML = `<div class="help-now"><strong>What to do right now</strong><span class="sub">${escape(nowTip)}</span></div>
        <div class="help-tabs" role="tablist">
          <button type="button" class="help-tab ${role === 'member' ? 'active' : ''}" data-role="member">Member</button>
          <button type="button" class="help-tab ${role === 'host' ? 'active' : ''}" data-role="host">Host</button>
          <button type="button" class="help-tab ${role === 'spectator' ? 'active' : ''}" data-role="spectator">Spectator</button>
        </div>
        ${content}`;
      body.querySelectorAll('.help-tab').forEach(btn => {
        btn.onclick = () => renderRole(btn.dataset.role);
      });
    };
    renderRole(defaultRole);
    dlg.showModal();
  }
  try {
    options = await api('/options');
    const code = new URLSearchParams(location.search).get('room')?.toUpperCase();
    let saved;
    try { saved = JSON.parse(localStorage.getItem('cricket-room')); } catch { localStorage.removeItem('cricket-room'); }
    if (saved && (!code || code === saved.code)) {
      try { enter(await api('/rooms/' + saved.code + '/resume', { token: saved.token })); return; }
      catch { localStorage.removeItem('cricket-room'); }
    }
    if (code) {
      try { preview = await api('/rooms/' + encodeURIComponent(code)); mode = 'join'; }
      catch (e) { notify(e.message); }
    }
    home();
  } catch { main.innerHTML = '<section class="card"><h2>Unable to connect</h2><p class="sub">Please refresh to try again.</p></section>'; }
}
init();
