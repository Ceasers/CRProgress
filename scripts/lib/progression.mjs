import {
  GAME_MAX_LEVEL,
  RARITY_ORDER,
  START_LEVEL,
  TOTAL_CARDS_TO_MAX,
  TOTAL_GOLD_TO_MAX,
  UPGRADE_CARDS,
  UPGRADE_GOLD,
} from './constants.mjs';

const ASSET_BASE_URL = 'https://royaleapi.github.io/cr-api-assets/cards-150';

const CARD_SLUG_OVERRIDES = {
  'P.E.K.K.A': 'pekka',
  'Mini P.E.K.K.A': 'mini-pekka',
};

export function toCardAssetSlug(name) {
  const clean = String(name ?? '').trim();
  if (!clean) return '';
  if (CARD_SLUG_OVERRIDES[clean]) return CARD_SLUG_OVERRIDES[clean];
  return clean
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getFallbackIconUrls(name, hasEvolution = false) {
  const slug = toCardAssetSlug(name);
  if (!slug) {
    return { medium: null, evolutionMedium: null };
  }
  return {
    medium: `${ASSET_BASE_URL}/${slug}.png`,
    evolutionMedium: hasEvolution ? `${ASSET_BASE_URL}/${slug}-ev1.png` : null,
  };
}

/**
 * Normalize a Clash Royale player tag to uppercase with leading "#".
 */
export function normalizeTag(rawTag) {
  const cleaned = String(rawTag ?? '')
    .trim()
    .toUpperCase()
    .replace(/^#/, '')
    .replace(/O/g, '0');
  if (!cleaned) {
    throw new Error('Player tag cannot be empty');
  }
  return `#${cleaned}`;
}

export function encodeTag(rawTag) {
  return encodeURIComponent(normalizeTag(rawTag));
}

export function normalizeRarity(rarity) {
  const key = String(rarity ?? 'common').trim().toLowerCase();
  return START_LEVEL[key] ? key : 'common';
}

/**
 * Format a Date object as YYYY-MM-DD in the specified IANA timezone.
 */
export function formatDateInTimezone(date = new Date(), timeZone = 'Asia/Shanghai') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

/**
 * Sum upgrade requirements for target levels (fromLevel + 1) .. toLevel inclusive.
 */
function sumUpgradeTable(table, fromLevel, toLevel) {
  let sum = 0;
  for (let lvl = fromLevel + 1; lvl <= toLevel; lvl += 1) {
    sum += table[lvl] ?? 0;
  }
  return sum;
}

/**
 * Convert Clash Royale API card level (relative to rarity start level) to real level (1..16).
 */
export function toRealLevel(apiLevel, rarity, apiMaxLevel) {
  const r = normalizeRarity(rarity);
  const startLevel = START_LEVEL[r];
  if (typeof apiLevel !== 'number' || Number.isNaN(apiLevel)) {
    return startLevel;
  }
  // Standard CR API returns level starting from 1 for all rarities:
  // realLevel = startLevel + (apiLevel - 1)
  // Guard in case an endpoint already returns real level directly (e.g., apiMaxLevel === 16).
  let realLevel;
  if (typeof apiMaxLevel === 'number' && apiMaxLevel >= GAME_MAX_LEVEL) {
    realLevel = apiLevel;
  } else {
    realLevel = startLevel + (apiLevel - 1);
  }
  return Math.min(GAME_MAX_LEVEL, Math.max(startLevel, Math.round(realLevel)));
}

/**
 * Compute detailed progression metrics for a single card.
 */
export function computeCardProgress(rawCard, { unlocked = true, isSupport = false } = {}) {
  const rarity = normalizeRarity(rawCard.rarity);
  const startLevel = START_LEVEL[rarity];
  const cardTable = UPGRADE_CARDS[rarity];
  const goldTable = UPGRADE_GOLD[rarity];
  const totalCardsFromStart = TOTAL_CARDS_TO_MAX[rarity];
  const totalGoldFromStart = TOTAL_GOLD_TO_MAX[rarity];
  const hasEvolution = (rawCard.maxEvolutionLevel ?? 0) > 0;
  const evolutionUnlocked = (rawCard.evolutionLevel ?? 0) > 0;
  const maxEvolutionLevel = rawCard.maxEvolutionLevel ?? 0;
  const evolutionLevel = rawCard.evolutionLevel ?? 0;
  const fallbackIcons = getFallbackIconUrls(rawCard.name, hasEvolution);
  const iconUrl = rawCard.iconUrls?.medium || fallbackIcons.medium;
  const evolutionIconUrl = rawCard.iconUrls?.evolutionMedium || fallbackIcons.evolutionMedium;

  if (!unlocked) {
    return {
      id: rawCard.id,
      name: rawCard.name,
      rarity,
      isSupport,
      unlocked: false,
      elixirCost: rawCard.elixirCost ?? null,
      startLevel,
      apiLevel: 0,
      realLevel: 0,
      maxLevel: GAME_MAX_LEVEL,
      count: 0,
      isMaxed: false,
      nextLevelCards: 1,
      nextLevelGold: 0,
      canUpgradeNext: false,
      upgradeableLevels: 0,
      canMaxCards: false,
      totalCardsRemainingFromLevel: 1 + totalCardsFromStart,
      cardsNeededToMax: 1 + totalCardsFromStart,
      overflowCards: 0,
      goldNeededToMax: totalGoldFromStart,
      cardsCollectedTowardMax: 0,
      totalCardsToMaxWithUnlock: 1 + totalCardsFromStart,
      goldSpent: 0,
      totalGoldToMax: totalGoldFromStart,
      cardProgressPct: 0,
      goldProgressPct: 0,
      overallProgressPct: 0,
      hasEvolution,
      evolutionUnlocked: false,
      evolutionLevel: 0,
      maxEvolutionLevel,
      starLevel: 0,
      iconUrl,
      evolutionIconUrl,
    };
  }

  const realLevel = toRealLevel(rawCard.level, rarity, rawCard.maxLevel);
  const count = Math.max(0, Math.floor(rawCard.count ?? 0));
  const isMaxed = realLevel >= GAME_MAX_LEVEL;

  const totalCardsRemainingFromLevel = isMaxed
    ? 0
    : sumUpgradeTable(cardTable, realLevel, GAME_MAX_LEVEL);
  const goldNeededToMax = isMaxed
    ? 0
    : sumUpgradeTable(goldTable, realLevel, GAME_MAX_LEVEL);

  const cardsNeededToMax = Math.max(0, totalCardsRemainingFromLevel - count);
  const overflowCards = isMaxed ? count : Math.max(0, count - totalCardsRemainingFromLevel);

  const nextLevelCards = isMaxed ? 0 : cardTable[realLevel + 1];
  const nextLevelGold = isMaxed ? 0 : goldTable[realLevel + 1];
  const canUpgradeNext = !isMaxed && count >= nextLevelCards;

  // How many consecutive upgrades current copies cover
  let upgradeableLevels = 0;
  let runningCopies = 0;
  for (let lvl = realLevel + 1; lvl <= GAME_MAX_LEVEL; lvl += 1) {
    const req = cardTable[lvl];
    if (runningCopies + req <= count) {
      runningCopies += req;
      upgradeableLevels += 1;
    } else {
      break;
    }
  }

  const canMaxCards = !isMaxed && count >= totalCardsRemainingFromLevel;

  const cardsSpentSoFar = sumUpgradeTable(cardTable, startLevel, realLevel);
  const goldSpent = sumUpgradeTable(goldTable, startLevel, realLevel);

  const cardsCollectedTowardMax = Math.min(
    totalCardsFromStart,
    cardsSpentSoFar + Math.min(count, totalCardsRemainingFromLevel),
  );

  const cardProgressPct =
    totalCardsFromStart > 0 ? round2((cardsCollectedTowardMax / totalCardsFromStart) * 100) : 100;
  const goldProgressPct =
    totalGoldFromStart > 0 ? round2((goldSpent / totalGoldFromStart) * 100) : 100;
  const overallProgressPct = round2((cardProgressPct + goldProgressPct) / 2);

  return {
    id: rawCard.id,
    name: rawCard.name,
    rarity,
    isSupport,
    unlocked: true,
    elixirCost: rawCard.elixirCost ?? null,
    startLevel,
    apiLevel: rawCard.level ?? 1,
    realLevel,
    maxLevel: GAME_MAX_LEVEL,
    count,
    isMaxed,
    nextLevelCards,
    nextLevelGold,
    canUpgradeNext,
    upgradeableLevels,
    canMaxCards,
    totalCardsRemainingFromLevel,
    cardsNeededToMax,
    overflowCards,
    goldNeededToMax,
    cardsCollectedTowardMax,
    totalCardsToMaxWithUnlock: 1 + totalCardsFromStart,
    goldSpent,
    totalGoldToMax: totalGoldFromStart,
    cardProgressPct,
    goldProgressPct,
    overallProgressPct,
    hasEvolution,
    evolutionUnlocked,
    evolutionLevel,
    maxEvolutionLevel,
    starLevel: rawCard.starLevel ?? 0,
    iconUrl,
    evolutionIconUrl,
  };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Aggregate a list of computed cards into summary totals and rarity breakdowns.
 */
export function summarizeCards(cards) {
  let unlockedCount = 0;
  let maxedCount = 0;
  let upgradeableNextCount = 0;
  let canMaxCardsCount = 0;
  let cardsNeededToMax = 0;
  let goldNeededToMax = 0;
  let totalCopiesOwned = 0;
  let totalOverflowCards = 0;
  let cardsCollectedTowardMax = 0;
  let totalCardsRequiredAll = 0;
  let goldSpent = 0;
  let totalGoldRequiredAll = 0;
  let evoAvailable = 0;
  let evoUnlocked = 0;
  let totalLevelSum = 0;
  let maxLevelSum = 0;

  const rarityBuckets = Object.fromEntries(
    RARITY_ORDER.map((r) => [
      r,
      {
        rarity: r,
        count: 0,
        unlockedCount: 0,
        maxedCount: 0,
        upgradeableNextCount: 0,
        canMaxCardsCount: 0,
        cardsNeededToMax: 0,
        goldNeededToMax: 0,
        totalCopiesOwned: 0,
        cardsCollectedTowardMax: 0,
        totalCardsRequiredAll: 0,
        goldSpent: 0,
        totalGoldRequiredAll: 0,
        cardProgressPct: 0,
        goldProgressPct: 0,
        overallProgressPct: 0,
      },
    ]),
  );

  for (const c of cards) {
    const b = rarityBuckets[c.rarity];
    b.count += 1;
    maxLevelSum += c.maxLevel;

    const cardReq = c.unlocked ? TOTAL_CARDS_TO_MAX[c.rarity] : 1 + TOTAL_CARDS_TO_MAX[c.rarity];
    const goldReq = TOTAL_GOLD_TO_MAX[c.rarity];

    totalCardsRequiredAll += cardReq;
    totalGoldRequiredAll += goldReq;
    b.totalCardsRequiredAll += cardReq;
    b.totalGoldRequiredAll += goldReq;

    if (c.unlocked) {
      unlockedCount += 1;
      b.unlockedCount += 1;
      totalLevelSum += c.realLevel;
      totalCopiesOwned += c.count;
      b.totalCopiesOwned += c.count;
      totalOverflowCards += c.overflowCards;
    }
    if (c.isMaxed) {
      maxedCount += 1;
      b.maxedCount += 1;
    }
    if (c.canUpgradeNext) {
      upgradeableNextCount += 1;
      b.upgradeableNextCount += 1;
    }
    if (c.canMaxCards) {
      canMaxCardsCount += 1;
      b.canMaxCardsCount += 1;
    }

    cardsNeededToMax += c.cardsNeededToMax;
    goldNeededToMax += c.goldNeededToMax;
    cardsCollectedTowardMax += c.cardsCollectedTowardMax;
    goldSpent += c.goldSpent;

    b.cardsNeededToMax += c.cardsNeededToMax;
    b.goldNeededToMax += c.goldNeededToMax;
    b.cardsCollectedTowardMax += c.cardsCollectedTowardMax;
    b.goldSpent += c.goldSpent;

    if (c.hasEvolution) {
      evoAvailable += 1;
      if (c.evolutionUnlocked) evoUnlocked += 1;
    }
  }

  const cardProgressPct =
    totalCardsRequiredAll > 0 ? round2((cardsCollectedTowardMax / totalCardsRequiredAll) * 100) : 0;
  const goldProgressPct =
    totalGoldRequiredAll > 0 ? round2((goldSpent / totalGoldRequiredAll) * 100) : 0;
  const overallProgressPct = round2((cardProgressPct + goldProgressPct) / 2);

  const byRarity = RARITY_ORDER.map((r) => {
    const b = rarityBuckets[r];
    b.cardProgressPct =
      b.totalCardsRequiredAll > 0
        ? round2((b.cardsCollectedTowardMax / b.totalCardsRequiredAll) * 100)
        : 0;
    b.goldProgressPct =
      b.totalGoldRequiredAll > 0 ? round2((b.goldSpent / b.totalGoldRequiredAll) * 100) : 0;
    b.overallProgressPct = round2((b.cardProgressPct + b.goldProgressPct) / 2);
    return b;
  });

  return {
    cardCount: cards.length,
    unlockedCount,
    maxedCount,
    upgradeableNextCount,
    canMaxCardsCount,
    cardsNeededToMax,
    goldNeededToMax,
    totalCopiesOwned,
    totalOverflowCards,
    cardsCollectedTowardMax,
    totalCardsRequiredAll,
    goldSpent,
    totalGoldRequiredAll,
    cardProgressPct,
    goldProgressPct,
    overallProgressPct,
    avgLevel: unlockedCount > 0 ? round2(totalLevelSum / unlockedCount) : 0,
    totalLevelSum,
    maxLevelSum,
    evolutions: {
      available: evoAvailable,
      unlocked: evoUnlocked,
      progressPct: evoAvailable > 0 ? round2((evoUnlocked / evoAvailable) * 100) : 0,
    },
    byRarity,
  };
}

export function computeLevelDistribution(cards) {
  const counts = Array.from({ length: GAME_MAX_LEVEL }, (_, idx) => ({
    level: idx + 1,
    count: 0,
    upgradeable: 0,
  }));
  for (const c of cards) {
    if (!c.unlocked) continue;
    const slot = counts[c.realLevel - 1];
    if (slot) {
      slot.count += 1;
      if (c.canUpgradeNext) slot.upgradeable += 1;
    }
  }
  return counts;
}

/**
 * Build full snapshot JSON from Clash Royale /players/{tag} and /cards payloads.
 */
export function buildSnapshot(
  playerRaw,
  catalogRaw,
  {
    fetchedAt = new Date().toISOString(),
    timeZone = 'Asia/Shanghai',
    isDemo = false,
  } = {},
) {
  const playerTag = normalizeTag(playerRaw.tag);
  const playerCards = Array.isArray(playerRaw.cards) ? playerRaw.cards : [];
  const playerSupportCards = Array.isArray(playerRaw.supportCards) ? playerRaw.supportCards : [];
  const catalogItems = Array.isArray(catalogRaw?.items) ? catalogRaw.items : [];
  const catalogSupportItems = Array.isArray(catalogRaw?.supportItems)
    ? catalogRaw.supportItems
    : [];

  // Index catalog metadata for enrichment & missing card detection
  const catalogById = new Map();
  for (const item of catalogItems) catalogById.set(item.id, { ...item, isSupport: false });
  for (const item of catalogSupportItems) catalogById.set(item.id, { ...item, isSupport: true });

  const unlockedCards = playerCards.map((c) => {
    const meta = catalogById.get(c.id);
    const merged = meta
      ? {
          ...meta,
          ...c,
          rarity: c.rarity ?? meta.rarity,
          maxEvolutionLevel: c.maxEvolutionLevel ?? meta.maxEvolutionLevel,
          elixirCost: c.elixirCost ?? meta.elixirCost,
          iconUrls: { ...(meta.iconUrls ?? {}), ...(c.iconUrls ?? {}) },
        }
      : c;
    return computeCardProgress(merged, { unlocked: true, isSupport: false });
  });

  const unlockedSupportCards = playerSupportCards.map((c) => {
    const meta = catalogById.get(c.id);
    const merged = meta
      ? {
          ...meta,
          ...c,
          rarity: c.rarity ?? meta.rarity,
          iconUrls: { ...(meta.iconUrls ?? {}), ...(c.iconUrls ?? {}) },
        }
      : c;
    return computeCardProgress(merged, { unlocked: true, isSupport: true });
  });

  const unlockedIds = new Set([
    ...unlockedCards.map((c) => c.id),
    ...unlockedSupportCards.map((c) => c.id),
  ]);

  const missingCards = [];
  for (const item of catalogItems) {
    if (!unlockedIds.has(item.id)) {
      missingCards.push(computeCardProgress(item, { unlocked: false, isSupport: false }));
    }
  }
  for (const item of catalogSupportItems) {
    if (!unlockedIds.has(item.id)) {
      missingCards.push(computeCardProgress(item, { unlocked: false, isSupport: true }));
    }
  }

  const raritySort = (a, b) => {
    const rDiff = RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity);
    if (rDiff !== 0) return rDiff;
    if (b.realLevel !== a.realLevel) return b.realLevel - a.realLevel;
    return a.name.localeCompare(b.name);
  };

  unlockedCards.sort(raritySort);
  unlockedSupportCards.sort(raritySort);
  missingCards.sort(raritySort);

  const summary = summarizeCards(unlockedCards);
  const towerSummary = summarizeCards(unlockedSupportCards);
  const missingSummary = summarizeCards(missingCards);

  const levelDistribution = computeLevelDistribution(unlockedCards);
  const dateKey = formatDateInTimezone(new Date(fetchedAt), timeZone);

  return {
    schemaVersion: 1,
    isDemo,
    fetchedAt,
    dateKey,
    timeZone,
    maxLevel: GAME_MAX_LEVEL,
    player: {
      tag: playerTag,
      name: playerRaw.name ?? 'Unknown',
      expLevel: playerRaw.expLevel ?? 0,
      expPoints: playerRaw.expPoints ?? 0,
      trophies: playerRaw.trophies ?? 0,
      bestTrophies: playerRaw.bestTrophies ?? 0,
      wins: playerRaw.wins ?? 0,
      losses: playerRaw.losses ?? 0,
      battleCount: playerRaw.battleCount ?? 0,
      arena: playerRaw.arena?.name ?? null,
      clan: playerRaw.clan
        ? {
            tag: playerRaw.clan.tag,
            name: playerRaw.clan.name,
            badgeId: playerRaw.clan.badgeId ?? null,
          }
        : null,
      totalCatalogBattleCards: catalogItems.length || unlockedCards.length,
      totalCatalogSupportCards: catalogSupportItems.length || unlockedSupportCards.length,
    },
    summary,
    towerSummary,
    missingSummary,
    levelDistribution,
    cards: unlockedCards,
    supportCards: unlockedSupportCards,
    missingCards,
  };
}

/**
 * Check whether both latest.json and history.json already contain a real (non-demo)
 * snapshot for the given player tag and date key.
 */
export function hasRealSnapshotForDate(existingLatest, existingHistory, { playerTag, dateKey }) {
  const targetTag = normalizeTag(playerTag);
  const sameNormalizedTag = (rawTag) => {
    if (typeof rawTag !== 'string' || !rawTag.trim()) return false;
    return normalizeTag(rawTag) === targetTag;
  };

  const latestMatches = Boolean(
    existingLatest &&
      !existingLatest.isDemo &&
      existingLatest.dateKey === dateKey &&
      sameNormalizedTag(existingLatest.player?.tag),
  );

  const historyMatches =
    Array.isArray(existingHistory?.entries) &&
    existingHistory.entries.some((entry) =>
      Boolean(
        entry &&
          !entry.isDemo &&
          entry.date === dateKey &&
          sameNormalizedTag(entry.playerTag),
      ),
    );

  return latestMatches && historyMatches;
}

/**
 * Append or update today's history record (idempotent per playerTag + date).
 * When a real snapshot (isDemo === false) arrives, strips previous demo rows so
 * charts show only genuine progression.
 */
export function upsertHistory(existingHistory, snapshot, { maxEntries = 365 } = {}) {
  const baseEntries = Array.isArray(existingHistory?.entries) ? existingHistory.entries : [];
  const filtered = baseEntries.filter((entry) => {
    if (!snapshot.isDemo && entry.isDemo) return false;
    return !(entry.playerTag === snapshot.player.tag && entry.date === snapshot.dateKey);
  });

  const levelCounts = {};
  if (Array.isArray(snapshot.levelDistribution)) {
    for (const bucket of snapshot.levelDistribution) {
      if (bucket && bucket.count > 0) {
        levelCounts[String(bucket.level)] = bucket.count;
      }
    }
  }

  const newEntry = {
    date: snapshot.dateKey,
    playerTag: snapshot.player.tag,
    fetchedAt: snapshot.fetchedAt,
    isDemo: Boolean(snapshot.isDemo),
    trophies: snapshot.player.trophies,
    unlockedCount: snapshot.summary.unlockedCount,
    maxedCount: snapshot.summary.maxedCount,
    upgradeableNextCount: snapshot.summary.upgradeableNextCount,
    totalCopiesOwned: snapshot.summary.totalCopiesOwned,
    cardsNeededToMax: snapshot.summary.cardsNeededToMax,
    goldNeededToMax: snapshot.summary.goldNeededToMax,
    cardProgressPct: snapshot.summary.cardProgressPct,
    goldProgressPct: snapshot.summary.goldProgressPct,
    overallProgressPct: snapshot.summary.overallProgressPct,
    evoUnlocked: snapshot.summary.evolutions.unlocked,
    evoAvailable: snapshot.summary.evolutions.available,
    levelCounts,
  };

  const merged = [...filtered, newEntry].sort((a, b) => a.date.localeCompare(b.date));
  const trimmed = merged.length > maxEntries ? merged.slice(merged.length - maxEntries) : merged;

  return {
    schemaVersion: 1,
    updatedAt: snapshot.fetchedAt,
    entries: trimmed,
  };
}
