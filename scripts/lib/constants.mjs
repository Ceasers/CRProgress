export const GAME_MAX_LEVEL = 16;

export const RARITY_ORDER = ['champion', 'legendary', 'epic', 'rare', 'common'];

export const RARITY_META = {
  common: {
    key: 'common',
    startLevel: 1,
    color: '#5eb5f7',
    labelEn: 'Common',
    labelZh: '普通',
  },
  rare: {
    key: 'rare',
    startLevel: 3,
    color: '#f59e0b',
    labelEn: 'Rare',
    labelZh: '稀有',
  },
  epic: {
    key: 'epic',
    startLevel: 6,
    color: '#c084fc',
    labelEn: 'Epic',
    labelZh: '史诗',
  },
  legendary: {
    key: 'legendary',
    startLevel: 9,
    color: '#2dd4bf',
    labelEn: 'Legendary',
    labelZh: '传奇',
  },
  champion: {
    key: 'champion',
    startLevel: 11,
    color: '#fbbf24',
    labelEn: 'Champion',
    labelZh: '英雄',
  },
};

export const START_LEVEL = {
  common: 1,
  rare: 3,
  epic: 6,
  legendary: 9,
  champion: 11,
};

/**
 * 2026 Clash Royale upgrade card copies required to reach target level L (key = L).
 * Verified against Clash Royale Wiki (Lv 1-16 economy, EWC retired).
 * Totals (excluding initial unlock copy):
 *   common: 23,086 | rare: 4,786 | epic: 596 | legendary: 67 | champion: 40
 */
export const UPGRADE_CARDS = {
  common: {
    2: 2,
    3: 4,
    4: 10,
    5: 20,
    6: 50,
    7: 100,
    8: 200,
    9: 400,
    10: 800,
    11: 1000,
    12: 1500,
    13: 2500,
    14: 3500,
    15: 5500,
    16: 7500,
  },
  rare: {
    4: 2,
    5: 4,
    6: 10,
    7: 20,
    8: 50,
    9: 100,
    10: 200,
    11: 300,
    12: 400,
    13: 550,
    14: 750,
    15: 1000,
    16: 1400,
  },
  epic: {
    7: 2,
    8: 4,
    9: 10,
    10: 20,
    11: 30,
    12: 50,
    13: 70,
    14: 100,
    15: 130,
    16: 180,
  },
  legendary: {
    10: 2,
    11: 4,
    12: 6,
    13: 9,
    14: 12,
    15: 14,
    16: 20,
  },
  champion: {
    12: 1,
    13: 5,
    14: 8,
    15: 11,
    16: 15,
  },
};

/**
 * 2026 Clash Royale upgrade gold required to reach target level L (key = L).
 * Totals:
 *   common: 365,625 | rare: 365,600 | epic: 364,400 | legendary: 355,000 | champion: 335,000
 */
export const UPGRADE_GOLD = {
  common: {
    2: 5,
    3: 20,
    4: 50,
    5: 150,
    6: 400,
    7: 1000,
    8: 2000,
    9: 4000,
    10: 8000,
    11: 15000,
    12: 25000,
    13: 40000,
    14: 60000,
    15: 90000,
    16: 120000,
  },
  rare: {
    4: 50,
    5: 150,
    6: 400,
    7: 1000,
    8: 2000,
    9: 4000,
    10: 8000,
    11: 15000,
    12: 25000,
    13: 40000,
    14: 60000,
    15: 90000,
    16: 120000,
  },
  epic: {
    7: 400,
    8: 2000,
    9: 4000,
    10: 8000,
    11: 15000,
    12: 25000,
    13: 40000,
    14: 60000,
    15: 90000,
    16: 120000,
  },
  legendary: {
    10: 5000,
    11: 15000,
    12: 25000,
    13: 40000,
    14: 60000,
    15: 90000,
    16: 120000,
  },
  champion: {
    12: 25000,
    13: 40000,
    14: 60000,
    15: 90000,
    16: 120000,
  },
};

export const TOTAL_CARDS_TO_MAX = Object.fromEntries(
  RARITY_ORDER.map((rarity) => [
    rarity,
    Object.values(UPGRADE_CARDS[rarity]).reduce((acc, v) => acc + v, 0),
  ]),
);

export const TOTAL_GOLD_TO_MAX = Object.fromEntries(
  RARITY_ORDER.map((rarity) => [
    rarity,
    Object.values(UPGRADE_GOLD[rarity]).reduce((acc, v) => acc + v, 0),
  ]),
);
