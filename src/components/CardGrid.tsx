import { useState, type CSSProperties } from 'react';
import { ArrowUpCircle, CheckCircle2, Coins, Lock, Sparkles } from 'lucide-react';
import type { Dict, Lang } from '../types-ui';
import type { CardItem } from '../types';
import { formatCompact, formatNumber, RARITY_LABELS, RARITY_STYLES } from '../i18n';
import { getCardImageCandidates } from '../utils/cardImages';

interface CardGridProps {
  t: Dict;
  lang: Lang;
  cards: CardItem[];
}

function CardAvatar({ card }: { card: CardItem }) {
  const candidates = getCardImageCandidates(card);
  const [srcIdx, setSrcIdx] = useState(0);
  const src = srcIdx < candidates.length ? candidates[srcIdx] : null;
  const initials = card.name
    .split(/[\s.-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  return (
    <div className="card-avatar">
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setSrcIdx((idx) => idx + 1)}
        />
      ) : (
        <span className="card-avatar-fallback" aria-hidden="true">
          {initials}
        </span>
      )}
      {card.elixirCost !== null && (
        <span className="elixir-pip" title="Elixir">
          {card.elixirCost}
        </span>
      )}
    </div>
  );
}

function renderStatus(card: CardItem, t: Dict) {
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
}

export function CardGrid({ t, lang, cards }: CardGridProps) {
  return (
    <div className="card-grid">
      {cards.map((card) => {
        const style = RARITY_STYLES[card.rarity];
        const vars = {
          '--rarity-color': style.color,
          '--rarity-bg': style.bg,
          '--rarity-border': style.border,
        } as CSSProperties;

        const barPct = card.isMaxed
          ? 100
          : card.nextLevelCards > 0
            ? Math.min(100, (card.count / card.nextLevelCards) * 100)
            : 0;

        return (
          <article key={card.id} className={`card-tile ${card.isMaxed ? 'is-maxed' : ''}`} style={vars}>
            <div className="card-tile-top">
              <CardAvatar key={card.id} card={card} />
              <div className="card-title-block">
                <div className="card-name" title={card.name}>
                  {card.name}
                </div>
                <div className="card-level-row">
                  <span className={`level-pill ${card.isMaxed ? 'maxed' : ''}`}>
                    {card.unlocked ? `Lv.${card.realLevel}` : RARITY_LABELS[lang][card.rarity]}
                  </span>
                  {card.hasEvolution && (
                    <span className={`evo-pill ${card.evolutionUnlocked ? '' : 'locked'}`}>
                      <Sparkles size={9} style={{ verticalAlign: '-1px', marginRight: 2 }} aria-hidden="true" />
                      {card.evolutionUnlocked ? t.evoBadge : t.evoLocked}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="card-copies-bar">
              <div className="card-copies-row">
                <span>
                  {card.isMaxed
                    ? t.overflowLabel.replace('{n}', formatNumber(card.overflowCards, lang))
                    : card.unlocked
                      ? `${formatNumber(card.count, lang)} / ${formatNumber(card.nextLevelCards, lang)}`
                      : `${RARITY_LABELS[lang][card.rarity]}`}
                </span>
                <span>{card.overallProgressPct.toFixed(0)}%</span>
              </div>
              <div className="mini-track" aria-hidden="true">
                <div
                  className="mini-fill"
                  style={{
                    width: `${barPct}%`,
                    background: card.isMaxed
                      ? '#fbbf24'
                      : card.canUpgradeNext
                        ? '#34d399'
                        : style.color,
                  }}
                />
              </div>
            </div>

            <div>{renderStatus(card, t)}</div>

            <div className="card-next-gold">
              <span className="card-next-gold-label">
                <Coins size={12} aria-hidden="true" />
                {t.nextGoldLabel}
              </span>
              <strong
                className={
                  card.unlocked && !card.isMaxed && card.nextLevelGold > 0 ? 'gold-txt' : 'muted-txt'
                }
              >
                {card.unlocked && !card.isMaxed && card.nextLevelGold > 0
                  ? formatNumber(card.nextLevelGold, lang)
                  : '—'}
              </strong>
            </div>

            <div className="card-max-need">
              <div className="need-cell">
                <span>{t.needGoldShort}</span>
                <strong className={card.goldNeededToMax > 0 ? 'gold-txt' : ''}>
                  {card.goldNeededToMax > 0 ? formatCompact(card.goldNeededToMax, lang) : '0'}
                </strong>
              </div>
              <div className="need-cell">
                <span>{t.needCardsShort}</span>
                <strong>
                  {card.cardsNeededToMax > 0 ? formatNumber(card.cardsNeededToMax, lang) : '0'}
                </strong>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
