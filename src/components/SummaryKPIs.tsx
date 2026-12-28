import { ArrowUpCircle, Coins, Crown, Layers, Sparkles } from 'lucide-react';
import type { Dict, Lang } from '../types-ui';
import type { CollectionSummary, HistoryEntry } from '../types';
import { formatCompact, formatNumber } from '../i18n';

interface SummaryKPIsProps {
  t: Dict;
  lang: Lang;
  summary: CollectionSummary;
  towerCount: number;
  missingCount: number;
  includeTowers: boolean;
  includeMissing: boolean;
  onToggleTowers: () => void;
  onToggleMissing: () => void;
  prevEntry: HistoryEntry | null;
  latestEntry: HistoryEntry | null;
  showDeltas: boolean;
}

export function SummaryKPIs({
  t,
  lang,
  summary,
  towerCount,
  missingCount,
  includeTowers,
  includeMissing,
  onToggleTowers,
  onToggleMissing,
  prevEntry,
  latestEntry,
  showDeltas,
}: SummaryKPIsProps) {
  const goldDelta =
    showDeltas && prevEntry && latestEntry
      ? latestEntry.goldNeededToMax - prevEntry.goldNeededToMax
      : null;
  const cardsDelta =
    showDeltas && prevEntry && latestEntry
      ? latestEntry.cardsNeededToMax - prevEntry.cardsNeededToMax
      : null;

  return (
    <section className="panel" aria-labelledby="kpi-section-heading">
      <div className="section-header">
        <div>
          <h2 className="section-title" id="kpi-section-heading">
            <Coins size={18} color="#fbbf24" aria-hidden="true" />
            <span>{t.kpiSectionTitle}</span>
          </h2>
          <p className="section-subtitle">
            {t.scopeLabel}：{t.scopeBase}
            {includeTowers ? ` + ${t.tabTower}` : ''}
            {includeMissing ? ` + ${t.tabMissing}` : ''}
          </p>
        </div>
        <div className="scope-controls">
          <label className="scope-toggle">
            <input type="checkbox" checked={includeTowers} onChange={onToggleTowers} />
            <span>
              {t.includeTowers} ({towerCount})
            </span>
          </label>
          <label className="scope-toggle">
            <input type="checkbox" checked={includeMissing} onChange={onToggleMissing} />
            <span>
              {t.includeMissing} ({missingCount})
            </span>
          </label>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card gold">
          <span className="kpi-label">
            <Coins size={14} color="#fbbf24" aria-hidden="true" />
            {t.kpiGoldNeeded}
          </span>
          <span className="kpi-value" title={formatNumber(summary.goldNeededToMax, lang)}>
            {formatNumber(summary.goldNeededToMax, lang)}
          </span>
          <span className="kpi-sub">
            {t.kpiGoldSub} {formatCompact(summary.goldSpent, lang)} ({summary.goldProgressPct.toFixed(1)}%)
          </span>
          {goldDelta !== null && goldDelta !== 0 && (
            <span className="kpi-delta">
              {t.vsYesterday} {goldDelta > 0 ? `+${formatCompact(goldDelta, lang)}` : formatCompact(goldDelta, lang)}
            </span>
          )}
        </div>

        <div className="kpi-card blue">
          <span className="kpi-label">
            <Layers size={14} color="#38bdf8" aria-hidden="true" />
            {t.kpiCardsNeeded}
          </span>
          <span className="kpi-value" title={formatNumber(summary.cardsNeededToMax, lang)}>
            {formatNumber(summary.cardsNeededToMax, lang)}
          </span>
          <span className="kpi-sub">
            {t.kpiCardsSub} {formatCompact(summary.totalCopiesOwned, lang)}
          </span>
          {cardsDelta !== null && cardsDelta !== 0 && (
            <span className="kpi-delta">
              {t.vsYesterday}{' '}
              {cardsDelta > 0 ? `+${formatCompact(cardsDelta, lang)}` : formatCompact(cardsDelta, lang)}
            </span>
          )}
        </div>

        <div className="kpi-card green">
          <span className="kpi-label">
            <Crown size={14} color="#34d399" aria-hidden="true" />
            {t.kpiMaxed}
          </span>
          <span className="kpi-value">
            {summary.maxedCount} / {summary.cardCount}
          </span>
          <span className="kpi-sub">
            {t.kpiMaxedSub} Lv.{summary.avgLevel.toFixed(2)}
          </span>
        </div>

        <div className="kpi-card blue">
          <span className="kpi-label">
            <ArrowUpCircle size={14} color="#7dd3fc" aria-hidden="true" />
            {t.kpiUpgradeable}
          </span>
          <span className="kpi-value">{summary.upgradeableNextCount}</span>
          <span className="kpi-sub">
            {summary.canMaxCardsCount} {t.kpiUpgradeableSub}
          </span>
        </div>

        <div className="kpi-card purple">
          <span className="kpi-label">
            <Sparkles size={14} color="#c084fc" aria-hidden="true" />
            {t.kpiEvo}
          </span>
          <span className="kpi-value">
            {summary.evolutions.unlocked} / {summary.evolutions.available}
          </span>
          <span className="kpi-sub">
            {t.kpiEvoSub} ({summary.evolutions.progressPct.toFixed(1)}%)
          </span>
        </div>
      </div>
    </section>
  );
}
