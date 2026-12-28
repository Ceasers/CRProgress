import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { CollectionSummary, HistoryData, RaritySummary, SnapshotData } from './types';
import type { Lang } from './types-ui';
import { DICT, RARITY_ORDER } from './i18n';
import { TopBar } from './components/TopBar';
import { DemoBanner } from './components/DemoBanner';
import { PlayerHero } from './components/PlayerHero';
import { SummaryKPIs } from './components/SummaryKPIs';
import { RarityBreakdown } from './components/RarityBreakdown';
import { ChartsSection } from './components/ChartsSection';
import { CardExplorer } from './components/CardExplorer';

function mergeSummaries(parts: CollectionSummary[]): CollectionSummary {
  const byRarityMap = new Map<string, RaritySummary>();
  for (const r of RARITY_ORDER) {
    byRarityMap.set(r, {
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
    });
  }

  let cardCount = 0;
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
  let totalLevelSum = 0;
  let maxLevelSum = 0;
  let evoAvailable = 0;
  let evoUnlocked = 0;

  for (const p of parts) {
    cardCount += p.cardCount;
    unlockedCount += p.unlockedCount;
    maxedCount += p.maxedCount;
    upgradeableNextCount += p.upgradeableNextCount;
    canMaxCardsCount += p.canMaxCardsCount;
    cardsNeededToMax += p.cardsNeededToMax;
    goldNeededToMax += p.goldNeededToMax;
    totalCopiesOwned += p.totalCopiesOwned;
    totalOverflowCards += p.totalOverflowCards;
    cardsCollectedTowardMax += p.cardsCollectedTowardMax;
    totalCardsRequiredAll += p.totalCardsRequiredAll;
    goldSpent += p.goldSpent;
    totalGoldRequiredAll += p.totalGoldRequiredAll;
    totalLevelSum += p.totalLevelSum;
    maxLevelSum += p.maxLevelSum;
    evoAvailable += p.evolutions.available;
    evoUnlocked += p.evolutions.unlocked;

    for (const r of p.byRarity) {
      const target = byRarityMap.get(r.rarity);
      if (!target) continue;
      target.count += r.count;
      target.unlockedCount += r.unlockedCount;
      target.maxedCount += r.maxedCount;
      target.upgradeableNextCount += r.upgradeableNextCount;
      target.canMaxCardsCount += r.canMaxCardsCount;
      target.cardsNeededToMax += r.cardsNeededToMax;
      target.goldNeededToMax += r.goldNeededToMax;
      target.totalCopiesOwned += r.totalCopiesOwned;
      target.cardsCollectedTowardMax += r.cardsCollectedTowardMax;
      target.totalCardsRequiredAll += r.totalCardsRequiredAll;
      target.goldSpent += r.goldSpent;
      target.totalGoldRequiredAll += r.totalGoldRequiredAll;
    }
  }

  const byRarity = RARITY_ORDER.map((r) => {
    const b = byRarityMap.get(r)!;
    b.cardProgressPct =
      b.totalCardsRequiredAll > 0
        ? Math.round((b.cardsCollectedTowardMax / b.totalCardsRequiredAll) * 10000) / 100
        : 0;
    b.goldProgressPct =
      b.totalGoldRequiredAll > 0
        ? Math.round((b.goldSpent / b.totalGoldRequiredAll) * 10000) / 100
        : 0;
    b.overallProgressPct = Math.round(((b.cardProgressPct + b.goldProgressPct) / 2) * 100) / 100;
    return b;
  });

  const cardProgressPct =
    totalCardsRequiredAll > 0
      ? Math.round((cardsCollectedTowardMax / totalCardsRequiredAll) * 10000) / 100
      : 0;
  const goldProgressPct =
    totalGoldRequiredAll > 0
      ? Math.round((goldSpent / totalGoldRequiredAll) * 10000) / 100
      : 0;
  const overallProgressPct = Math.round(((cardProgressPct + goldProgressPct) / 2) * 100) / 100;

  return {
    cardCount,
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
    avgLevel: unlockedCount > 0 ? Math.round((totalLevelSum / unlockedCount) * 100) / 100 : 0,
    totalLevelSum,
    maxLevelSum,
    evolutions: {
      available: evoAvailable,
      unlocked: evoUnlocked,
      progressPct:
        evoAvailable > 0 ? Math.round((evoUnlocked / evoAvailable) * 10000) / 100 : 0,
    },
    byRarity,
  };
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('crprogress_lang');
      return saved === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });
  const [snapshot, setSnapshot] = useState<SnapshotData | null>(null);
  const [history, setHistory] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [includeTowers, setIncludeTowers] = useState(false);
  const [includeMissing, setIncludeMissing] = useState(false);

  const t = DICT[lang];

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    try {
      localStorage.setItem('crprogress_lang', lang);
    } catch {
      // ignore storage quota / privacy mode issues
    }
  }, [lang]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const base = import.meta.env.BASE_URL;
    try {
      const [latestRes, histRes] = await Promise.all([
        fetch(`${base}data/latest.json`, { cache: 'no-cache' }),
        fetch(`${base}data/history.json`, { cache: 'no-cache' }).catch(() => null),
      ]);
      if (!latestRes.ok) {
        throw new Error(`HTTP ${latestRes.status} loading latest.json`);
      }
      const latestJson = (await latestRes.json()) as SnapshotData;
      setSnapshot(latestJson);
      if (histRes && histRes.ok) {
        setHistory((await histRes.json()) as HistoryData);
      } else {
        setHistory({ schemaVersion: 1, updatedAt: null, entries: [] });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeSummary = useMemo(() => {
    if (!snapshot) return null;
    const parts: CollectionSummary[] = [snapshot.summary];
    if (includeTowers) parts.push(snapshot.towerSummary);
    if (includeMissing) parts.push(snapshot.missingSummary);
    return parts.length === 1 ? snapshot.summary : mergeSummaries(parts);
  }, [snapshot, includeTowers, includeMissing]);

  const scopedHistory = useMemo(() => {
    if (!snapshot || !history) return [];
    return history.entries
      .filter((e) => e.playerTag === snapshot.player.tag)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [snapshot, history]);

  const latestEntry = scopedHistory.length >= 1 ? scopedHistory[scopedHistory.length - 1] : null;
  const prevEntry = scopedHistory.length >= 2 ? scopedHistory[scopedHistory.length - 2] : null;

  return (
    <>
      <TopBar
        t={t}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'))}
        playerTag={snapshot?.player.tag ?? '#2G8890R8'}
        fetchedAt={snapshot?.fetchedAt}
        timeZone={snapshot?.timeZone}
      />

      <main className="app-shell">
        {loading && (
          <div className="panel state-card" role="status">
            <div className="spinner" aria-hidden="true" />
            <p className="section-subtitle">{t.loadingText}</p>
          </div>
        )}

        {!loading && error && (
          <div className="panel state-card" role="alert">
            <AlertCircle size={32} color="#f87171" aria-hidden="true" />
            <h1 className="section-title">{t.errorTitle}</h1>
            <p className="section-subtitle">{error}</p>
            <button type="button" className="lang-btn" onClick={loadData}>
              {t.retryBtn}
            </button>
          </div>
        )}

        {!loading && !error && snapshot && activeSummary && (
          <>
            {snapshot.isDemo && <DemoBanner t={t} />}

            <PlayerHero
              t={t}
              lang={lang}
              player={snapshot.player}
              summary={activeSummary}
              prevEntry={includeTowers || includeMissing ? null : prevEntry}
              latestEntry={includeTowers || includeMissing ? null : latestEntry}
            />

            <SummaryKPIs
              t={t}
              lang={lang}
              summary={activeSummary}
              towerCount={snapshot.supportCards.length}
              missingCount={snapshot.missingCards.length}
              includeTowers={includeTowers}
              includeMissing={includeMissing}
              onToggleTowers={() => setIncludeTowers((v) => !v)}
              onToggleMissing={() => setIncludeMissing((v) => !v)}
              prevEntry={prevEntry}
              latestEntry={latestEntry}
              showDeltas={!includeTowers && !includeMissing}
            />

            <RarityBreakdown t={t} lang={lang} byRarity={activeSummary.byRarity} />

            <ChartsSection
              t={t}
              lang={lang}
              levelDistribution={snapshot.levelDistribution}
              historyEntries={scopedHistory}
            />

            <CardExplorer
              t={t}
              lang={lang}
              unlockedCards={snapshot.cards}
              supportCards={snapshot.supportCards}
              missingCards={snapshot.missingCards}
            />
          </>
        )}

        <footer className="footer">
          <p>{t.footerNote}</p>
          <p>
            <a
              href="https://github.com/Ceasers/CRProgress"
              target="_blank"
              rel="noreferrer"
            >
              GitHub · Ceasers/CRProgress
            </a>{' '}
            · {t.refreshLabel}
          </p>
        </footer>
      </main>
    </>
  );
}
