import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  GAME_MAX_LEVEL,
  TOTAL_CARDS_TO_MAX,
  TOTAL_GOLD_TO_MAX,
} from './constants.mjs';
import {
  buildSnapshot,
  computeCardProgress,
  hasRealSnapshotForDate,
  normalizeTag,
  upsertHistory,
} from './progression.mjs';

test('upgrade table totals match verified 2026 Level 16 economy', () => {
  assert.equal(GAME_MAX_LEVEL, 16);
  assert.deepEqual(TOTAL_CARDS_TO_MAX, {
    common: 23086,
    rare: 4786,
    epic: 596,
    legendary: 67,
    champion: 40,
  });
  assert.deepEqual(TOTAL_GOLD_TO_MAX, {
    common: 365625,
    rare: 365600,
    epic: 364400,
    legendary: 355000,
    champion: 335000,
  });
});

test('normalizeTag handles whitespace, hash prefix, and letter O', () => {
  assert.equal(normalizeTag(' 2g889or8 '), '#2G8890R8');
  assert.equal(normalizeTag('#2G8890R8'), '#2G8890R8');
  assert.throws(() => normalizeTag('   '));
});

test('common card at Lv 14 (API Lv 14, max 16) calculates remaining cards, gold, and overflow', () => {
  const c = computeCardProgress({
    id: 26000000,
    name: 'Knight',
    rarity: 'common',
    level: 14,
    maxLevel: 14,
    count: 6000,
    maxEvolutionLevel: 1,
    evolutionLevel: 1,
  });

  // Lv 14 -> 15 (5500 cards, 90000 gold) + Lv 15 -> 16 (7500 cards, 120000 gold)
  assert.equal(c.realLevel, 14);
  assert.equal(c.totalCardsRemainingFromLevel, 13000);
  assert.equal(c.cardsNeededToMax, 7000);
  assert.equal(c.overflowCards, 0);
  assert.equal(c.goldNeededToMax, 210000);
  assert.equal(c.canUpgradeNext, true);
  assert.equal(c.upgradeableLevels, 1);
  assert.equal(c.canMaxCards, false);
  assert.equal(c.evolutionUnlocked, true);
});

test('card with enough copies to max out flags canMaxCards and overflow correctly', () => {
  const c = computeCardProgress({
    id: 26000001,
    name: 'Archers',
    rarity: 'common',
    level: 15,
    maxLevel: 14,
    count: 8200,
  });

  assert.equal(c.realLevel, 15);
  assert.equal(c.cardsNeededToMax, 0);
  assert.equal(c.overflowCards, 700);
  assert.equal(c.goldNeededToMax, 120000);
  assert.equal(c.canUpgradeNext, true);
  assert.equal(c.canMaxCards, true);
});

test('maxed champion card at real level 16 needs zero gold and zero cards', () => {
  // Champion starts at 11 -> API level 6 corresponds to real level 16
  const c = computeCardProgress({
    id: 26000072,
    name: 'Archer Queen',
    rarity: 'champion',
    level: 6,
    maxLevel: 4,
    count: 3,
  });

  assert.equal(c.realLevel, 16);
  assert.equal(c.isMaxed, true);
  assert.equal(c.cardsNeededToMax, 0);
  assert.equal(c.goldNeededToMax, 0);
  assert.equal(c.overflowCards, 3);
  assert.equal(c.cardProgressPct, 100);
  assert.equal(c.goldProgressPct, 100);
});

test('missing card includes unlock copy and full upgrade gold from start level', () => {
  const c = computeCardProgress(
    { id: 26000099, name: 'Little Prince', rarity: 'champion' },
    { unlocked: false },
  );

  assert.equal(c.unlocked, false);
  assert.equal(c.cardsNeededToMax, 41); // 1 unlock + 40 upgrades
  assert.equal(c.goldNeededToMax, 335000);
});

test('buildSnapshot separates unlocked battle cards, support cards, and missing cards', () => {
  const player = {
    tag: '#2G8890R8',
    name: 'Tester',
    expLevel: 58,
    trophies: 8400,
    cards: [
      { id: 1, name: 'Knight', rarity: 'common', level: 16, maxLevel: 14, count: 0 },
      { id: 2, name: 'Hog Rider', rarity: 'rare', level: 12, maxLevel: 12, count: 1000 },
    ],
    supportCards: [
      { id: 101, name: 'Tower Princess', rarity: 'common', level: 15, maxLevel: 14, count: 2000 },
    ],
  };
  const catalog = {
    items: [
      { id: 1, name: 'Knight', rarity: 'common' },
      { id: 2, name: 'Hog Rider', rarity: 'rare' },
      { id: 3, name: 'Log', rarity: 'legendary' },
    ],
    supportItems: [
      { id: 101, name: 'Tower Princess', rarity: 'common' },
      { id: 102, name: 'Cannoneer', rarity: 'epic' },
    ],
  };

  const snap = buildSnapshot(player, catalog, { fetchedAt: '2026-12-28T21:00:00Z' });
  assert.equal(snap.cards.length, 2);
  assert.equal(snap.supportCards.length, 1);
  assert.equal(snap.missingCards.length, 2);
  assert.equal(snap.summary.maxedCount, 1);
  assert.equal(snap.towerSummary.cardCount, 1);
  assert.equal(snap.dateKey, '2026-12-29'); // UTC 21:00 -> UTC+8 05:00 next day
});

test('upsertHistory deduplicates same day and strips demo entries on real refresh', () => {
  const demoHistory = {
    entries: [
      { date: '2026-12-27', playerTag: '#2G8890R8', isDemo: true, overallProgressPct: 50 },
      { date: '2026-12-28', playerTag: '#2G8890R8', isDemo: true, overallProgressPct: 51 },
    ],
  };
  const realSnapshot = {
    player: { tag: '#2G8890R8', trophies: 8600 },
    dateKey: '2026-12-28',
    fetchedAt: '2026-12-28T21:00:00Z',
    isDemo: false,
    summary: {
      unlockedCount: 112,
      maxedCount: 25,
      upgradeableNextCount: 18,
      totalCopiesOwned: 40000,
      cardsNeededToMax: 300000,
      goldNeededToMax: 18000000,
      cardProgressPct: 68.5,
      goldProgressPct: 52.1,
      overallProgressPct: 60.3,
      evolutions: { unlocked: 14, available: 28 },
    },
    levelDistribution: [
      { level: 12, count: 0, upgradeable: 0 },
      { level: 13, count: 40, upgradeable: 20 },
      { level: 14, count: 30, upgradeable: 10 },
      { level: 15, count: 17, upgradeable: 5 },
      { level: 16, count: 25, upgradeable: 0 },
    ],
  };

  const updated = upsertHistory(demoHistory, realSnapshot);
  assert.equal(updated.entries.length, 1);
  assert.equal(updated.entries[0].isDemo, false);
  assert.equal(updated.entries[0].date, '2026-12-28');
  assert.deepEqual(updated.entries[0].levelCounts, { 13: 40, 14: 30, 15: 17, 16: 25 });

  // Re-running same day updates in place rather than duplicating
  const updated2 = upsertHistory(updated, {
    ...realSnapshot,
    summary: { ...realSnapshot.summary, maxedCount: 26 },
    levelDistribution: [
      { level: 13, count: 40, upgradeable: 20 },
      { level: 14, count: 30, upgradeable: 10 },
      { level: 15, count: 16, upgradeable: 5 },
      { level: 16, count: 26, upgradeable: 0 },
    ],
  });
  assert.equal(updated2.entries.length, 1);
  assert.equal(updated2.entries[0].maxedCount, 26);
  assert.deepEqual(updated2.entries[0].levelCounts, { 13: 40, 14: 30, 15: 16, 16: 26 });
});

test('computeCardProgress populates RoyaleAPI fallback icons and prefers official API iconUrls', () => {
  const fallback = computeCardProgress({
    id: 26000018,
    name: 'Mini P.E.K.K.A',
    rarity: 'rare',
    level: 10,
    maxLevel: 12,
    count: 100,
    maxEvolutionLevel: 1,
    evolutionLevel: 1,
  });
  assert.equal(fallback.iconUrl, 'https://royaleapi.github.io/cr-api-assets/cards-150/mini-pekka.png');
  assert.equal(
    fallback.evolutionIconUrl,
    'https://royaleapi.github.io/cr-api-assets/cards-150/mini-pekka-ev1.png',
  );

  const official = computeCardProgress({
    id: 26000000,
    name: 'Knight',
    rarity: 'common',
    level: 12,
    maxLevel: 14,
    count: 50,
    maxEvolutionLevel: 1,
    evolutionLevel: 1,
    iconUrls: {
      medium: 'https://api-assets.clashroyale.com/cards/300/knight.png',
      evolutionMedium: 'https://api-assets.clashroyale.com/cardevolutions/300/knight.png',
    },
  });
  assert.equal(official.iconUrl, 'https://api-assets.clashroyale.com/cards/300/knight.png');
  assert.equal(
    official.evolutionIconUrl,
    'https://api-assets.clashroyale.com/cardevolutions/300/knight.png',
  );
});

test('hasRealSnapshotForDate returns true only when both latest and history match real tag and date', () => {
  const realLatest = {
    isDemo: false,
    dateKey: '2026-12-29',
    player: { tag: '#2G8890R8' },
  };
  const realHistory = {
    entries: [{ date: '2026-12-29', playerTag: '#2G8890R8', isDemo: false }],
  };

  assert.equal(
    hasRealSnapshotForDate(realLatest, realHistory, {
      playerTag: '2g889or8',
      dateKey: '2026-12-29',
    }),
    true,
  );
  assert.equal(
    hasRealSnapshotForDate(null, realHistory, {
      playerTag: '#2G8890R8',
      dateKey: '2026-12-29',
    }),
    false,
  );
  assert.equal(
    hasRealSnapshotForDate({ ...realLatest, isDemo: true }, realHistory, {
      playerTag: '#2G8890R8',
      dateKey: '2026-12-29',
    }),
    false,
  );
  assert.equal(
    hasRealSnapshotForDate(
      realLatest,
      { entries: [{ date: '2026-12-29', playerTag: '#2G8890R8', isDemo: true }] },
      { playerTag: '#2G8890R8', dateKey: '2026-12-29' },
    ),
    false,
  );
  assert.equal(
    hasRealSnapshotForDate(realLatest, realHistory, {
      playerTag: '#2G8890R8',
      dateKey: '2026-12-30',
    }),
    false,
  );
  assert.equal(
    hasRealSnapshotForDate(realLatest, realHistory, {
      playerTag: '#99999999',
      dateKey: '2026-12-29',
    }),
    false,
  );
});
