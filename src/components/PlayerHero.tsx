import { Award, Shield, Swords, TrendingUp, Trophy } from 'lucide-react';
import type { Dict, Lang } from '../types-ui';
import type { CollectionSummary, HistoryEntry, PlayerInfo } from '../types';
import { formatNumber } from '../i18n';

interface PlayerHeroProps {
  t: Dict;
  lang: Lang;
  player: PlayerInfo;
  summary: CollectionSummary;
  prevEntry: HistoryEntry | null;
  latestEntry: HistoryEntry | null;
}

export function PlayerHero({ t, lang, player, summary, prevEntry, latestEntry }: PlayerHeroProps) {
  const progressDelta =
    prevEntry && latestEntry ? +(summary.overallProgressPct - prevEntry.overallProgressPct).toFixed(2) : null;

  return (
    <section className="panel hero-panel" aria-label={player.name}>
      <div className="level-crest" aria-label={`King Level ${player.expLevel}`}>
        <svg viewBox="0 0 88 92" aria-hidden="true">
          <defs>
            <linearGradient id="crestGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <path
            d="M44 4 L80 18 L76 62 L44 88 L12 62 L8 18 Z"
            fill="url(#crestGrad)"
            stroke="#93c5fd"
            strokeWidth="3"
          />
          <path
            d="M44 12 L71 23 L68 58 L44 79 L20 58 L17 23 Z"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.5"
          />
        </svg>
        <span className="level-crest-val">{player.expLevel}</span>
      </div>

      <div className="hero-identity">
        <div className="hero-name-row">
          <h1 className="hero-name">{player.name}</h1>
          <span className="hero-tag">{player.tag}</span>
        </div>
        <div className="hero-stats">
          <span className="hero-stat-item">
            <Trophy size={16} color="#fbbf24" aria-hidden="true" />
            <span>{t.trophies}</span>
            <strong>{formatNumber(player.trophies, lang)}</strong>
          </span>
          <span className="hero-stat-item">
            <Award size={16} color="#38bdf8" aria-hidden="true" />
            <span>{t.bestTrophies}</span>
            <strong>{formatNumber(player.bestTrophies, lang)}</strong>
          </span>
          <span className="hero-stat-item">
            <Swords size={16} color="#c084fc" aria-hidden="true" />
            <span>{t.wins}</span>
            <strong>{formatNumber(player.wins, lang)}</strong>
          </span>
          <span className="hero-stat-item">
            <Shield size={16} color="#34d399" aria-hidden="true" />
            <span>{player.clan ? player.clan.name : t.noClan}</span>
          </span>
        </div>
      </div>

      <div className="hero-progress-box">
        <div className="hero-progress-head">
          <span className="hero-progress-label" title={t.overallProgressHint}>
            {t.overallProgress}
          </span>
          {progressDelta !== null ? (
            <span className={`delta-chip ${progressDelta >= 0 ? 'pos' : 'neutral'}`}>
              <TrendingUp size={12} aria-hidden="true" />
              {t.vsYesterday} {progressDelta >= 0 ? '+' : ''}
              {progressDelta}%
            </span>
          ) : (
            <span className="delta-chip neutral">{t.noPrevDay}</span>
          )}
        </div>
        <div
          className="rp-bar-track"
          role="progressbar"
          aria-valuenow={summary.overallProgressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t.overallProgress}
        >
          <div className="rp-bar-fill" style={{ width: `${Math.min(100, summary.overallProgressPct)}%` }} />
          <span className="rp-bar-text">{summary.overallProgressPct.toFixed(2)}%</span>
        </div>
        <div className="hero-sub-bars">
          <div>
            <div className="mini-progress-row">
              <span>{t.cardProgress}</span>
              <strong>{summary.cardProgressPct.toFixed(1)}%</strong>
            </div>
            <div className="mini-track">
              <div
                className="mini-fill"
                style={{ width: `${Math.min(100, summary.cardProgressPct)}%`, background: '#38bdf8' }}
              />
            </div>
          </div>
          <div>
            <div className="mini-progress-row">
              <span>{t.goldProgress}</span>
              <strong>{summary.goldProgressPct.toFixed(1)}%</strong>
            </div>
            <div className="mini-track">
              <div
                className="mini-fill"
                style={{ width: `${Math.min(100, summary.goldProgressPct)}%`, background: '#fbbf24' }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
