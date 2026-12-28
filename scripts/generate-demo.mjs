import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSnapshot, formatDateInTimezone, upsertHistory } from './lib/progression.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'public', 'data');

/**
 * Deterministic PRNG so demo data is reproducible across runs.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COMMONS = [
  ['Knight', 3, 26000000, true],
  ['Archers', 3, 26000001, true],
  ['Bomber', 2, 26000013, true],
  ['Skeletons', 1, 26000010, true],
  ['Goblins', 2, 26000002, false],
  ['Spear Goblins', 2, 26000019, false],
  ['Ice Spirit', 1, 26000030, true],
  ['Fire Spirit', 1, 26000031, false],
  ['Electro Spirit', 1, 26000084, false],
  ['Bats', 2, 26000049, true],
  ['Zap', 2, 28000008, true],
  ['Giant Snowball', 2, 28000017, true],
  ['Arrows', 3, 28000001, false],
  ['Firecracker', 3, 26000064, true],
  ['Cannon', 3, 27000000, true],
  ['Mortar', 4, 27000002, true],
  ['Tesla', 4, 27000006, true],
  ['Minions', 3, 26000005, false],
  ['Minion Horde', 5, 26000022, false],
  ['Goblin Gang', 3, 26000041, false],
  ['Skeleton Barrel', 3, 26000056, true],
  ['Royal Delivery', 3, 28000018, false],
  ['Barbarians', 5, 26000008, true],
  ['Royal Recruits', 7, 26000047, true],
  ['Royal Giant', 6, 26000024, true],
  ['Elite Barbarians', 6, 26000043, false],
  ['Rascals', 5, 26000053, false],
  ['Skeleton Dragons', 4, 26000080, false],
  ['Berserker', 2, 26000102, false],
];

const RARES = [
  ['Hog Rider', 4, 26000021, false],
  ['Musketeer', 4, 26000014, true],
  ['Valkyrie', 4, 26000011, true],
  ['Mini P.E.K.K.A', 4, 26000018, false],
  ['Giant', 5, 26000003, false],
  ['Wizard', 5, 26000017, true],
  ['Ice Golem', 2, 26000038, false],
  ['Dart Goblin', 3, 26000040, true],
  ['Battle Ram', 4, 26000036, true],
  ['Fireball', 4, 28000000, false],
  ['Rocket', 6, 28000003, false],
  ['Earthquake', 3, 28000014, false],
  ['Mega Minion', 3, 26000039, false],
  ['Flying Machine', 4, 26000057, false],
  ['Zappies', 4, 26000052, false],
  ['Goblin Cage', 4, 27000012, true],
  ['Bomb Tower', 4, 27000004, false],
  ['Inferno Tower', 5, 27000003, false],
  ['Tombstone', 3, 27000009, false],
  ['Goblin Hut', 5, 27000001, false],
  ['Furnace', 4, 27000010, false],
  ['Barbarian Hut', 6, 27000005, false],
  ['Elixir Collector', 6, 27000007, false],
  ['Royal Hogs', 5, 26000059, false],
  ['Battle Healer', 4, 26000068, false],
  ['Elixir Golem', 3, 26000067, false],
  ['Three Musketeers', 9, 26000028, false],
  ['Heal Spirit', 1, 28000016, false],
  ['Suspicious Bush', 2, 26000096, false],
  ['Goblin Demolisher', 4, 26000095, false],
];

const EPICS = [
  ['P.E.K.K.A', 7, 26000004, true],
  ['Golem', 8, 26000009, false],
  ['Balloon', 5, 26000006, false],
  ['Witch', 5, 26000007, false],
  ['Prince', 5, 26000016, false],
  ['Dark Prince', 4, 26000027, false],
  ['Baby Dragon', 4, 26000015, false],
  ['Poison', 4, 28000009, false],
  ['Lightning', 6, 28000007, false],
  ['Freeze', 4, 28000005, false],
  ['Tornado', 3, 28000012, false],
  ['Goblin Barrel', 3, 28000004, true],
  ['Wall Breakers', 2, 26000058, true],
  ['Guards', 3, 26000025, false],
  ['Skeleton Army', 3, 26000012, false],
  ['Bowler', 5, 26000034, false],
  ['Executioner', 5, 26000045, false],
  ['Hunter', 4, 26000044, false],
  ['Electro Dragon', 5, 26000063, true],
  ['Electro Giant', 7, 26000085, false],
  ['Giant Skeleton', 6, 26000020, false],
  ['Goblin Giant', 6, 26000060, true],
  ['X-Bow', 6, 27000008, false],
  ['Goblin Drill', 4, 27000013, true],
  ['Mirror', 1, 28000006, false],
  ['Clone', 3, 28000013, false],
  ['Rage', 2, 28000002, false],
  ['Barbarian Barrel', 2, 28000015, false],
  ['Cannon Cart', 5, 26000054, false],
  ['Void', 3, 28000023, false],
  ['Rune Giant', 4, 26000099, false],
];

const LEGENDARIES = [
  ['The Log', 2, 28000011, false],
  ['Miner', 3, 26000032, false],
  ['Princess', 3, 26000026, false],
  ['Ice Wizard', 3, 26000023, false],
  ['Electro Wizard', 4, 26000042, false],
  ['Inferno Dragon', 4, 26000037, false],
  ['Lumberjack', 4, 26000035, true],
  ['Bandit', 3, 26000046, false],
  ['Royal Ghost', 3, 26000050, false],
  ['Magic Archer', 4, 26000062, false],
  ['Night Witch', 4, 26000048, false],
  ['Mega Knight', 7, 26000055, true],
  ['Lava Hound', 7, 26000029, false],
  ['Sparky', 6, 26000033, false],
  ['Graveyard', 5, 28000010, false],
  ['Ram Rider', 5, 26000051, false],
  ['Fisherman', 3, 26000061, false],
  ['Mother Witch', 4, 26000083, false],
  ['Phoenix', 4, 26000087, false],
  ['Goblin Machine', 5, 26000097, false],
  ['Spirit Empress', 6, 26000103, false],
];

const CHAMPIONS = [
  ['Archer Queen', 5, 26000072, false],
  ['Golden Knight', 4, 26000074, false],
  ['Skeleton King', 4, 26000069, false],
  ['Mighty Miner', 4, 26000065, false],
  ['Monk', 5, 26000077, false],
  ['Little Prince', 3, 26000093, false],
  ['Goblinstein', 5, 26000098, false],
  ['Boss Bandit', 6, 26000101, false],
];

const SUPPORT_CARDS = [
  ['Tower Princess', 'common', 159000000],
  ['Cannoneer', 'epic', 159000001],
  ['Dagger Duchess', 'legendary', 159000002],
  ['Royal Chef', 'legendary', 159000004],
];

const START_LEVEL = {
  common: 1,
  rare: 3,
  epic: 6,
  legendary: 9,
  champion: 11,
};

function makeCatalog() {
  const items = [];
  const pushGroup = (list, rarity) => {
    for (const [name, elixirCost, id, hasEvo] of list) {
      items.push({
        id,
        name,
        rarity,
        elixirCost,
        maxLevel: 16 - START_LEVEL[rarity] + 1,
        ...(hasEvo ? { maxEvolutionLevel: 1 } : {}),
      });
    }
  };
  pushGroup(COMMONS, 'common');
  pushGroup(RARES, 'rare');
  pushGroup(EPICS, 'epic');
  pushGroup(LEGENDARIES, 'legendary');
  pushGroup(CHAMPIONS, 'champion');

  const supportItems = SUPPORT_CARDS.map(([name, rarity, id]) => ({
    id,
    name,
    rarity,
    maxLevel: 16 - START_LEVEL[rarity] + 1,
  }));

  return { items, supportItems };
}

function buildPlayerAtDay(catalog, rng, dayOffset) {
  const missingIds = new Set([26000101, 26000103, 26000099]); // 3 locked demo cards
  const missingSupportIds = new Set([159000004]); // Royal Chef locked

  const cards = [];
  for (const item of catalog.items) {
    if (missingIds.has(item.id)) continue;
    const start = START_LEVEL[item.rarity];
    const roll = rng();

    let realLevel;
    if (roll > 0.78) realLevel = 16;
    else if (roll > 0.56) realLevel = 15;
    else if (roll > 0.30) realLevel = 14;
    else if (roll > 0.14) realLevel = 13;
    else realLevel = Math.max(start, 11 + Math.floor(rng() * 2));

    // Gently lower levels on older history days so trend slopes upward
    if (dayOffset <= -4 && realLevel === 15 && rng() > 0.7) realLevel = 14;
    if (dayOffset <= -2 && realLevel === 16 && rng() > 0.85) realLevel = 15;

    let count = 0;
    if (realLevel === 16) {
      count = Math.floor(rng() * (item.rarity === 'common' ? 320 : item.rarity === 'rare' ? 60 : 8));
    } else if (item.rarity === 'common') {
      count = Math.floor(600 + rng() * 8200 + (dayOffset + 6) * 140);
    } else if (item.rarity === 'rare') {
      count = Math.floor(150 + rng() * 1550 + (dayOffset + 6) * 28);
    } else if (item.rarity === 'epic') {
      count = Math.floor(20 + rng() * 210 + (dayOffset + 6) * 4);
    } else if (item.rarity === 'legendary') {
      count = Math.floor(2 + rng() * 22 + (dayOffset + 6) * 0.4);
    } else {
      count = Math.floor(1 + rng() * 16 + (dayOffset + 6) * 0.3);
    }

    const evoUnlocked = Boolean(item.maxEvolutionLevel) && rng() > 0.46;

    cards.push({
      id: item.id,
      name: item.name,
      rarity: item.rarity,
      level: realLevel - start + 1,
      maxLevel: 14 - start + 1, // mirror classic API relative maxLevel
      count,
      ...(item.maxEvolutionLevel
        ? { maxEvolutionLevel: 1, evolutionLevel: evoUnlocked ? 1 : 0 }
        : {}),
      starLevel: realLevel >= 14 && rng() > 0.55 ? 1 + Math.floor(rng() * 3) : 0,
    });
  }

  const supportCards = [];
  for (const s of catalog.supportItems) {
    if (missingSupportIds.has(s.id)) continue;
    const start = START_LEVEL[s.rarity];
    const realLevel = s.id === 159000000 ? 16 : s.id === 159000001 ? 14 : 13;
    supportCards.push({
      id: s.id,
      name: s.name,
      rarity: s.rarity,
      level: realLevel - start + 1,
      maxLevel: 14 - start + 1,
      count: s.id === 159000000 ? 120 : s.id === 159000001 ? 84 : 7,
    });
  }

  return {
    tag: '#2G8890R8',
    name: 'RoyaleDemo',
    expLevel: 62,
    expPoints: 48200,
    trophies: 8840 + (dayOffset + 6) * 18,
    bestTrophies: 9000,
    wins: 4820 + (dayOffset + 6) * 4,
    losses: 4120 + (dayOffset + 6) * 3,
    battleCount: 9120,
    arena: { name: 'Legendary Arena' },
    clan: { tag: '#CLAN888', name: 'Demo Clan' },
    cards,
    supportCards,
  };
}

async function main() {
  const catalog = makeCatalog();
  const baseDate = new Date('2026-12-27T21:00:00Z'); // 2026-12-28 05:00 UTC+8
  let history = { schemaVersion: 1, updatedAt: null, entries: [] };
  let latestSnapshot = null;

  for (let offset = -6; offset <= 0; offset += 1) {
    const dt = new Date(baseDate.getTime() + offset * 24 * 60 * 60 * 1000);
    // Use fixed seed for card structure + gentle progression offset
    const rng = mulberry32(20261228);
    const player = buildPlayerAtDay(catalog, rng, offset);
    const snapshot = buildSnapshot(player, catalog, {
      fetchedAt: dt.toISOString(),
      timeZone: 'Asia/Shanghai',
      isDemo: true,
    });
    history = upsertHistory(history, snapshot);
    if (offset === 0) latestSnapshot = snapshot;
  }

  // Ensure dateKey reflects Asia/Shanghai cleanly
  console.log(
    `[demo] Generated ${latestSnapshot.cards.length} unlocked battle cards, ` +
      `${latestSnapshot.supportCards.length} tower troops, ` +
      `${latestSnapshot.missingCards.length} missing cards (${formatDateInTimezone(baseDate, 'Asia/Shanghai')}).`,
  );
  console.log(
    `[demo] Summary: overall=${latestSnapshot.summary.overallProgressPct}%, ` +
      `maxed=${latestSnapshot.summary.maxedCount}, ` +
      `goldNeeded=${latestSnapshot.summary.goldNeededToMax.toLocaleString()}, ` +
      `cardsNeeded=${latestSnapshot.summary.cardsNeededToMax.toLocaleString()}`,
  );

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(path.join(DATA_DIR, 'latest.json'), `${JSON.stringify(latestSnapshot, null, 2)}\n`, 'utf8');
  await writeFile(path.join(DATA_DIR, 'history.json'), `${JSON.stringify(history, null, 2)}\n`, 'utf8');
}

main().catch((err) => {
  console.error('[demo] Failed:', err);
  process.exit(1);
});
