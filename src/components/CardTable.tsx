import { useMemo, useRef, useState } from 'react';
import { ArrowUp, ArrowUpCircle, CheckCircle2, Coins, Lock, Sparkles } from 'lucide-react';
import type { Dict, Lang } from '../types-ui';
import type { CardItem } from '../types';
import { formatNumber, RARITY_LABELS, RARITY_ORDER, RARITY_STYLES } from '../i18n';
import { getCardImageCandidates } from '../utils/cardImages';

interface CardTableProps {
  t: Dict;
  lang: Lang;
  cards: CardItem[];
}

type SortCol =
  | 'name'
  | 'rarity'
  | 'realLevel'
  | 'count'
  | 'nextLevelCards'
  | 'nextLevelGold'
  | 'goldNeededToMax'
  | 'cardsNeededToMax'
  | 'overallProgressPct';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function TableCardThumb({ card, color }: { card: CardItem; color: string }) {
  const candidates = getCardImageCandidates(card);
  const [srcIdx, setSrcIdx] = useState(0);
  const src = srcIdx < candidates.length ? candidates[srcIdx] : null;

  if (!src) {
    return (
      <span
        className="table-rarity-dot"
        style={{ background: color }}
        aria-hidden="true"
      />
    );
  }
  return (
    <img
      className="table-card-thumb"
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setSrcIdx((idx) => idx + 1)}
    />
  );
}

export function CardTable({ t, lang, cards }: CardTableProps) {
  const [sortCol, setSortCol] = useState<SortCol>('goldNeededToMax');
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('descending');
  const statusRef = useRef<HTMLDivElement>(null);

  const sortedCards = useMemo(() => {
    const factor = sortDir === 'ascending' ? 1 : -1;
    return [...cards].sort((a, b) => {
      if (sortCol === 'name') {
        return factor * collator.compare(a.name, b.name);
      }
      if (sortCol === 'rarity') {
        const diff = RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity);
        return factor * (diff !== 0 ? diff : collator.compare(a.name, b.name));
      }
      if (sortCol === 'nextLevelGold' && sortDir === 'ascending') {
        const av = a.unlocked && !a.isMaxed && a.nextLevelGold > 0 ? a.nextLevelGold : Infinity;
        const bv = b.unlocked && !b.isMaxed && b.nextLevelGold > 0 ? b.nextLevelGold : Infinity;
        if (av !== bv) return av - bv;
        return collator.compare(a.name, b.name);
      }
      return factor * (a[sortCol] - b[sortCol]);
    });
  }, [cards, sortCol, sortDir]);

  const handleSort = (col: SortCol, label: string) => {
    const nextDir: 'ascending' | 'descending' =
      sortCol === col && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortCol(col);
    setSortDir(nextDir);
    if (statusRef.current) {
      statusRef.current.textContent = t.tableSortedAnnounce
        .replace('{col}', label)
        .replace('{dir}', nextDir === 'ascending' ? t.dirAsc : t.dirDesc)
        .replace('{n}', String(cards.length));
    }
  };

  const renderSortTh = (col: SortCol, label: string, dataType: 'text' | 'number') => {
    const ariaSort = sortCol === col ? sortDir : undefined;
    return (
      <th scope="col" data-type={dataType} aria-sort={ariaSort}>
        <button
          type="button"
          aria-description={t.sortableHint}
          onClick={() => handleSort(col, label)}
        >
          <span>{label}</span>
          <ArrowUp className="sort-icon" aria-hidden="true" />
        </button>
      </th>
    );
  };

  const renderStatus = (card: CardItem) => {
    if (!card.unlocked) {
      return (
        <span className="status-badge locked">
          <Lock size={11} aria-hidden="true" />
          {t.statusLocked}
        </span>
      );
    }
    if (card.isMaxed) {
      return (
        <span className="status-badge maxed">
          <CheckCircle2 size={11} aria-hidden="true" />
          {t.statusMaxed}
        </span>
      );
    }
    if (card.canMaxCards) {
      return (
        <span className="status-badge can-max">
          <Coins size={11} aria-hidden="true" />
          {t.statusCanMax}
        </span>
      );
    }
    if (card.canUpgradeNext) {
      return (
        <span className="status-badge upgradeable">
          <ArrowUpCircle size={11} aria-hidden="true" />
          {t.statusUpgradeable.replace('{n}', String(card.upgradeableLevels))}
        </span>
      );
    }
    return <span className="status-badge collecting">{t.statusCollecting}</span>;
  };

  return (
    <>
      <div ref={statusRef} role="status" className="sr-only" aria-live="polite" />
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="cr-table-caption"
        className="table-wrapper"
      >
        <table className="cr-table">
          <caption id="cr-table-caption">{t.tableCaption}</caption>
          <thead>
            <tr>
              {renderSortTh('name', t.cardColName, 'text')}
              {renderSortTh('rarity', t.cardColRarity, 'text')}
              {renderSortTh('realLevel', t.cardColLevel, 'number')}
              {renderSortTh('count', t.cardColCopies, 'number')}
              {renderSortTh('nextLevelCards', t.cardColNext, 'number')}
              {renderSortTh('nextLevelGold', t.cardColNextGold, 'number')}
              {renderSortTh('goldNeededToMax', t.cardColGoldMax, 'number')}
              {renderSortTh('cardsNeededToMax', t.cardColCardsMax, 'number')}
              {renderSortTh('overallProgressPct', t.cardColProgress, 'number')}
              <th scope="col">{t.cardColStatus}</th>
            </tr>
          </thead>
          <tbody>
            {sortedCards.map((card) => {
              const style = RARITY_STYLES[card.rarity];
              return (
                <tr key={card.id}>
                  <th scope="row">
                    <span className="table-card-cell">
                      <TableCardThumb key={card.id} card={card} color={style.color} />
                      <span>{card.name}</span>
                      {card.hasEvolution && (
                        <span className={`evo-pill ${card.evolutionUnlocked ? '' : 'locked'}`}>
                          <Sparkles
                            size={9}
                            style={{ verticalAlign: '-1px', marginRight: 2 }}
                            aria-hidden="true"
                          />
                          {t.evoBadge}
                        </span>
                      )}
                    </span>
                  </th>
                  <td data-label={t.cardColRarity} style={{ color: style.color, fontWeight: 600 }}>
                    {RARITY_LABELS[lang][card.rarity]}
                  </td>
                  <td className="num" data-label={t.cardColLevel} data-value={card.realLevel}>
                    {card.unlocked ? (
                      <span className={`level-pill ${card.isMaxed ? 'maxed' : ''}`}>
                        Lv.{card.realLevel}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="num" data-label={t.cardColCopies} data-value={card.count}>
                    {formatNumber(card.count, lang)}
                  </td>
                  <td className="num" data-label={t.cardColNext} data-value={card.nextLevelCards}>
                    {card.isMaxed ? '—' : formatNumber(card.nextLevelCards, lang)}
                  </td>
                  <td
                    className="num"
                    data-label={t.cardColNextGold}
                    data-value={card.nextLevelGold}
                    style={{
                      color:
                        card.unlocked && !card.isMaxed && card.nextLevelGold > 0
                          ? '#fde68a'
                          : '#94a3b8',
                    }}
                  >
                    {card.isMaxed || !card.unlocked || card.nextLevelGold <= 0
                      ? '—'
                      : formatNumber(card.nextLevelGold, lang)}
                  </td>
                  <td
                    className="num"
                    data-label={t.cardColGoldMax}
                    data-value={card.goldNeededToMax}
                    style={{ color: card.goldNeededToMax > 0 ? '#fde68a' : '#94a3b8' }}
                  >
                    {formatNumber(card.goldNeededToMax, lang)}
                  </td>
                  <td
                    className="num"
                    data-label={t.cardColCardsMax}
                    data-value={card.cardsNeededToMax}
                  >
                    {formatNumber(card.cardsNeededToMax, lang)}
                  </td>
                  <td
                    className="num"
                    data-label={t.cardColProgress}
                    data-value={card.overallProgressPct}
                  >
                    <span className="inline-pct">
                      <span className="inline-pct-bar" aria-hidden="true">
                        <span
                          style={{
                            width: `${Math.min(100, card.overallProgressPct)}%`,
                            background: card.isMaxed ? '#fbbf24' : style.color,
                          }}
                        />
                      </span>
                      <span>{card.overallProgressPct.toFixed(1)}%</span>
                    </span>
                  </td>
                  <td data-label={t.cardColStatus}>{renderStatus(card)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
