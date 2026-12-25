import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = new Map();

function slug(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function setNumberOf(auctionSet) {
  const match = String(auctionSet || '').match(/^Set\s+(\d+)/i);
  return match ? Number(match[1]) : 99;
}

export function battingPositionRange(pos) {
  const p = String(pos || '').toLowerCase();
  if (p.includes('opener') || p.includes('1–2') || p.includes('1-2')) return '1–2';
  if (p.includes('top order') || p.includes('3–4') || p.includes('3-4')) return '3–4';
  if (p.includes('middle') || p.includes('finisher')) return '5–8';
  if (p.includes('lower order') || p.includes('tailender')) return '9–11';
  return '';
}

export function loadCatalogue(format) {
  if (!['ODI', 'Test'].includes(format)) throw new Error('Invalid format.');
  if (cache.has(format)) return cache.get(format);

  const dir = path.join(root, 'players_data', format);
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  const players = [];

  for (const file of files) {
    const raw = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
    for (const entry of raw.Players ?? []) {
      const setNum = setNumberOf(entry.Auction_Set);
      players.push({
        id: `${format.toLowerCase()}-${slug(entry.Country)}-${slug(entry.Player_Name)}`,
        name: entry.Player_Name,
        country: entry.Country,
        format: entry.Format || format,
        role: entry.Primary_Role,
        battingPosition: entry.Batting_Position || '',
        battingPosRange: battingPositionRange(entry.Batting_Position),
        battingStyle: entry.Batting_Style || '',
        bowlingStyle: entry.Bowling_Style || '',
        status: entry.Player_Status || '',
        setNumber: setNum,
        setName: entry.Auction_Set,
        basePriceCr: Number(entry.Base_Price_Cr),
        basePriceL: Math.round(Number(entry.Base_Price_Cr) * 100)
      });
    }
  }

  cache.set(format, players);
  return players;
}

export function shuffle(items, random = Math.random) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function buildAuctionQueue(format, random = Math.random) {
  const players = loadCatalogue(format);
  const bySet = new Map();
  for (const player of players) {
    if (!bySet.has(player.setNumber)) bySet.set(player.setNumber, []);
    bySet.get(player.setNumber).push(player);
  }
  const setNumbers = [...bySet.keys()].sort((a, b) => a - b);
  const queue = [];
  for (const num of setNumbers) {
    queue.push(...shuffle(bySet.get(num), random));
  }
  return queue;
}
