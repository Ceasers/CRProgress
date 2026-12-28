import { Clock, Crown, Globe } from 'lucide-react';
import type { Dict, Lang } from '../types-ui';
import { formatTimestampInTz } from '../i18n';

interface TopBarProps {
  t: Dict;
  lang: Lang;
  onToggleLang: () => void;
  playerTag: string;
  fetchedAt?: string;
  timeZone?: string;
}

export function TopBar({ t, lang, onToggleLang, playerTag, fetchedAt, timeZone }: TopBarProps) {
  return (
    <header className="topbar-wrap">
      <div className="topbar">
        <div className="brand-group">
          <div className="brand-crown" aria-hidden="true">
            <Crown size={19} strokeWidth={2.4} />
          </div>
          <div className="brand-title">
            <span>ROYALE PROGRESS</span>
            <span className="brand-sub">{t.brandSub}</span>
          </div>
        </div>
        <div className="topbar-meta">
          <span className="tag-pill">{playerTag}</span>
          {fetchedAt && (
            <span className="time-pill" title={t.refreshLabel}>
              <Clock size={14} aria-hidden="true" />
              <span>
                {t.updatedAt} {formatTimestampInTz(fetchedAt, timeZone || 'Asia/Shanghai', lang)} (UTC+8)
              </span>
            </span>
          )}
          <button
            type="button"
            className="lang-btn"
            onClick={onToggleLang}
            aria-label={lang === 'zh' ? 'Switch to English' : '切换为中文'}
          >
            <Globe size={14} aria-hidden="true" />
            <span>{t.langSwitch}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
