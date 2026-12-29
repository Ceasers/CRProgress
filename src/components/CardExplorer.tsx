import { useMemo, useState } from 'react';
import { LayoutGrid, List, Search, Swords } from 'lucide-react';
import type { Dict, Lang, RarityKey } from '../types-ui';
import type { CardItem } from '../types';
import { RARITY_LABELS, RARITY_ORDER } from '../i18n';
import { CardGrid } from './CardGrid';
import { CardTable } from './CardTable';

interface CardExplorerProps {
  t: Dict;
  lang: Lang;
  unlockedCards: CardItem[];
  supportCards: CardItem[];
  missingCards: CardItem[];
}

type CardTab = 'unlocked' | 'tower' | 'missing';
type StatusFilter = 'all' | 'upgradeable' | 'canMax' | 'needCards' | 'notMaxed' | 'maxed' | 'evo';
type SortOption =
  | 'goldDesc'
  | 'nextGoldAsc'
  | 'nextGoldDesc'
  | 'cardsDesc'
  | 'cardsAsc'
  | 'levelDesc'
  | 'levelAsc'
  | 'progressDesc'
  | 'progressAsc'
  | 'nameAsc';
type ViewMode = 'grid' | 'table';

export function CardExplorer({
  t,
  lang,
  unlockedCards,
  supportCards,
  missingCards,
}: CardExplorerProps) {
  const [tab, setTab] = useState<CardTab>('unlocked');
  const [search, setSearch] = useState('');
  const [rarity, setRarity] = useState<'all' | RarityKey>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('goldDesc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const sourceList =
    tab === 'unlocked' ? unlockedCards : tab === 'tower' ? supportCards : missingCards;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sourceList.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q)) return false;
      if (rarity !== 'all' && c.rarity !== rarity) return false;
      if (status === 'upgradeable' && !c.canUpgradeNext) return false;
      if (status === 'canMax' && !c.canMaxCards) return false;
      if (status === 'needCards' && c.cardsNeededToMax <= 0) return false;
      if (status === 'notMaxed' && c.isMaxed) return false;
      if (status === 'maxed' && !c.isMaxed) return false;
      if (status === 'evo' && !c.hasEvolution) return false;
      return true;
    });

    return list.sort((a, b) => {
      switch (sortBy) {
        case 'goldDesc':
          return b.goldNeededToMax - a.goldNeededToMax || b.cardsNeededToMax - a.cardsNeededToMax;
        case 'nextGoldAsc': {
          const ag = a.unlocked && !a.isMaxed && a.nextLevelGold > 0 ? a.nextLevelGold : Infinity;
          const bg = b.unlocked && !b.isMaxed && b.nextLevelGold > 0 ? b.nextLevelGold : Infinity;
          if (ag !== bg) return ag - bg;
          if (a.canUpgradeNext !== b.canUpgradeNext) return a.canUpgradeNext ? -1 : 1;
          return a.cardsNeededToMax - b.cardsNeededToMax || a.name.localeCompare(b.name);
        }
        case 'nextGoldDesc':
          return (
            b.nextLevelGold - a.nextLevelGold ||
            b.goldNeededToMax - a.goldNeededToMax ||
            a.name.localeCompare(b.name)
          );
        case 'cardsDesc':
          return b.cardsNeededToMax - a.cardsNeededToMax || b.goldNeededToMax - a.goldNeededToMax;
        case 'cardsAsc': {
          const ac = a.cardsNeededToMax > 0 ? a.cardsNeededToMax : Infinity;
          const bc = b.cardsNeededToMax > 0 ? b.cardsNeededToMax : Infinity;
          if (ac !== bc) return ac - bc;
          return a.goldNeededToMax - b.goldNeededToMax || a.name.localeCompare(b.name);
        }
        case 'levelDesc':
          return b.realLevel - a.realLevel || b.count - a.count;
        case 'levelAsc':
          return a.realLevel - b.realLevel || a.name.localeCompare(b.name);
        case 'progressDesc':
          return b.overallProgressPct - a.overallProgressPct || b.realLevel - a.realLevel;
        case 'progressAsc':
          return (
            a.overallProgressPct - b.overallProgressPct ||
            a.realLevel - b.realLevel ||
            a.name.localeCompare(b.name)
          );
        case 'nameAsc':
          return a.name.localeCompare(b.name);
      }
    });
  }, [sourceList, search, rarity, status, sortBy]);

  return (
    <section className="panel" aria-labelledby="explorer-heading">
      <div className="section-header">
        <h2 className="section-title" id="explorer-heading">
          <Swords size={18} color="#38bdf8" aria-hidden="true" />
          <span>{t.explorerTitle}</span>
        </h2>

        <div className="segmented" role="group" aria-label="View mode">
          <button
            type="button"
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} aria-hidden="true" />
            {t.viewGrid}
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
          >
            <List size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} aria-hidden="true" />
            {t.viewTable}
          </button>
        </div>
      </div>

      <div className="tabs-row" role="tablist" aria-label={t.explorerTitle}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'unlocked'}
          className="tab-btn"
          onClick={() => setTab('unlocked')}
        >
          <span>{t.tabUnlocked}</span>
          <span className="tab-count">{unlockedCards.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tower'}
          className="tab-btn"
          onClick={() => setTab('tower')}
        >
          <span>{t.tabTower}</span>
          <span className="tab-count">{supportCards.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'missing'}
          className="tab-btn"
          onClick={() => setTab('missing')}
        >
          <span>{t.tabMissing}</span>
          <span className="tab-count">{missingCards.length}</span>
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            placeholder={t.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t.searchPlaceholder}
          />
        </div>

        <select
          className="filter-select"
          value={rarity}
          onChange={(e) => setRarity(e.target.value as 'all' | RarityKey)}
          aria-label={t.filterRarityAll}
        >
          <option value="all">{t.filterRarityAll}</option>
          {RARITY_ORDER.map((r) => (
            <option key={r} value={r}>
              {RARITY_LABELS[lang][r]}
            </option>
          ))}
        </select>

        <select
          className="filter-select"
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          aria-label={t.filterStatusAll}
        >
          <option value="all">{t.filterStatusAll}</option>
          <option value="upgradeable">{t.filterStatusUpgradeable}</option>
          <option value="canMax">{t.filterStatusCanMax}</option>
          <option value="needCards">{t.filterStatusNeedCards}</option>
          <option value="notMaxed">{t.filterStatusNotMaxed}</option>
          <option value="maxed">{t.filterStatusMaxed}</option>
          <option value="evo">{t.filterStatusEvo}</option>
        </select>

        {viewMode === 'grid' && (
          <select
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label={t.sortLabel}
          >
            <option value="goldDesc">{t.sortGoldDesc}</option>
            <option value="nextGoldAsc">{t.sortNextGoldAsc}</option>
            <option value="nextGoldDesc">{t.sortNextGoldDesc}</option>
            <option value="cardsDesc">{t.sortCardsDesc}</option>
            <option value="cardsAsc">{t.sortCardsAsc}</option>
            <option value="levelDesc">{t.sortLevelDesc}</option>
            <option value="levelAsc">{t.sortLevelAsc}</option>
            <option value="progressDesc">{t.sortProgressDesc}</option>
            <option value="progressAsc">{t.sortProgressAsc}</option>
            <option value="nameAsc">{t.sortNameAsc}</option>
          </select>
        )}
      </div>

      <div className="result-count">{t.resultCount.replace('{n}', String(filtered.length))}</div>

      {filtered.length === 0 ? (
        <div className="state-card">
          <p className="section-subtitle">{t.emptyResult}</p>
        </div>
      ) : viewMode === 'grid' ? (
        <CardGrid t={t} lang={lang} cards={filtered} />
      ) : (
        <CardTable t={t} lang={lang} cards={filtered} />
      )}
    </section>
  );
}
