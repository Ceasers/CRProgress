import type { CSSProperties } from 'react';
import { BarChart3 } from 'lucide-react';
import type { Dict, Lang } from '../types-ui';
import type { RaritySummary } from '../types';
import { formatCompact, RARITY_LABELS, RARITY_STYLES } from '../i18n';

interface RarityBreakdownProps {
  t: Dict;
  lang: Lang;
  byRarity: RaritySummary[];
}

export function RarityBreakdown({ t, lang, byRarity }: RarityBreakdownProps) {
  return (
    <section className="panel" aria-labelledby="rarity-heading">
      <div className="section-header">
        <div>
          <h2 className="section-title" id="rarity-heading">
            <BarChart3 size={18} color="#38bdf8" aria-hidden="true" />
            <span>{t.rarityTitle}</span>
          </h2>
          <p className="section-subtitle">{t.raritySubtitle}</p>
        </div>
      </div>

      <div className="rarity-grid">
        {byRarity.map((r) => {
          const style = RARITY_STYLES[r.rarity];
          const vars = {
            '--rarity-color': style.color,
            '--rarity-border': style.border,
          } as CSSProperties;

          return (
            <div key={r.rarity} className="rarity-card" style={vars}>
              <div className="rarity-head">
                <span className="rarity-name">{RARITY_LABELS[lang][r.rarity]}</span>
                <span className="rarity-maxed">
                  {r.maxedCount}/{r.count} {t.maxedShort}
                </span>
              </div>
              <div className="rarity-pct">{r.overallProgressPct.toFixed(1)}%</div>
              <div className="rarity-bar" aria-hidden="true">
                <div
                  className="rarity-bar-fill"
                  style={{ width: `${Math.min(100, r.overallProgressPct)}%` }}
                />
              </div>
              <div className="rarity-footer">
                <span>
                  {t.goldLeftShort}: <strong>{formatCompact(r.goldNeededToMax, lang)}</strong>
                </span>
                <span>
                  {t.cardsLeftShort}: <strong>{formatCompact(r.cardsNeededToMax, lang)}</strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
