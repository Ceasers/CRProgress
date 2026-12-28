export type RarityKey = 'champion' | 'legendary' | 'epic' | 'rare' | 'common';

export type Lang = 'zh' | 'en';

export interface CardItem {
  id: number;
  name: string;
  rarity: RarityKey;
  isSupport: boolean;
  unlocked: boolean;
  elixirCost: number | null;
  startLevel: number;
  apiLevel: number;
  realLevel: number;
  maxLevel: number;
  count: number;
  isMaxed: boolean;
  nextLevelCards: number;
  nextLevelGold: number;
  canUpgradeNext: boolean;
  upgradeableLevels: number;
  canMaxCards: boolean;
  totalCardsRemainingFromLevel: number;
  cardsNeededToMax: number;
  overflowCards: number;
  goldNeededToMax: number;
  cardsCollectedTowardMax: number;
  totalCardsToMaxWithUnlock: number;
  goldSpent: number;
  totalGoldToMax: number;
  cardProgressPct: number;
  goldProgressPct: number;
  overallProgressPct: number;
  hasEvolution: boolean;
  evolutionUnlocked: boolean;
  evolutionLevel: number;
  maxEvolutionLevel: number;
  starLevel: number;
  iconUrl: string | null;
  evolutionIconUrl: string | null;
}

export interface RaritySummary {
  rarity: RarityKey;
  count: number;
  unlockedCount: number;
  maxedCount: number;
  upgradeableNextCount: number;
  canMaxCardsCount: number;
  cardsNeededToMax: number;
  goldNeededToMax: number;
  totalCopiesOwned: number;
  cardsCollectedTowardMax: number;
  totalCardsRequiredAll: number;
  goldSpent: number;
  totalGoldRequiredAll: number;
  cardProgressPct: number;
  goldProgressPct: number;
  overallProgressPct: number;
}

export interface CollectionSummary {
  cardCount: number;
  unlockedCount: number;
  maxedCount: number;
  upgradeableNextCount: number;
  canMaxCardsCount: number;
  cardsNeededToMax: number;
  goldNeededToMax: number;
  totalCopiesOwned: number;
  totalOverflowCards: number;
  cardsCollectedTowardMax: number;
  totalCardsRequiredAll: number;
  goldSpent: number;
  totalGoldRequiredAll: number;
  cardProgressPct: number;
  goldProgressPct: number;
  overallProgressPct: number;
  avgLevel: number;
  totalLevelSum: number;
  maxLevelSum: number;
  evolutions: {
    available: number;
    unlocked: number;
    progressPct: number;
  };
  byRarity: RaritySummary[];
}

export interface LevelDistBucket {
  level: number;
  count: number;
  upgradeable: number;
}

export interface PlayerInfo {
  tag: string;
  name: string;
  expLevel: number;
  expPoints: number;
  trophies: number;
  bestTrophies: number;
  wins: number;
  losses: number;
  battleCount: number;
  arena: string | null;
  clan: {
    tag: string;
    name: string;
    badgeId: number | null;
  } | null;
  totalCatalogBattleCards: number;
  totalCatalogSupportCards: number;
}

export interface SnapshotData {
  schemaVersion: number;
  isDemo: boolean;
  fetchedAt: string;
  dateKey: string;
  timeZone: string;
  maxLevel: number;
  player: PlayerInfo;
  summary: CollectionSummary;
  towerSummary: CollectionSummary;
  missingSummary: CollectionSummary;
  levelDistribution: LevelDistBucket[];
  cards: CardItem[];
  supportCards: CardItem[];
  missingCards: CardItem[];
}

export interface HistoryEntry {
  date: string;
  playerTag: string;
  fetchedAt: string;
  isDemo: boolean;
  trophies: number;
  unlockedCount: number;
  maxedCount: number;
  upgradeableNextCount: number;
  totalCopiesOwned: number;
  cardsNeededToMax: number;
  goldNeededToMax: number;
  cardProgressPct: number;
  goldProgressPct: number;
  overallProgressPct: number;
  evoUnlocked: number;
  evoAvailable: number;
  levelCounts?: Record<string, number>;
}

export interface HistoryData {
  schemaVersion: number;
  updatedAt: string | null;
  entries: HistoryEntry[];
}
