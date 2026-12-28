import { AlertTriangle, ExternalLink } from 'lucide-react';
import type { Dict } from '../i18n';

interface DemoBannerProps {
  t: Dict;
}

export function DemoBanner({ t }: DemoBannerProps) {
  return (
    <aside className="demo-banner" role="note" aria-label={t.demoTitle}>
      <AlertTriangle className="demo-banner-icon" size={20} aria-hidden="true" />
      <div className="demo-banner-body">
        <p className="demo-banner-title">{t.demoTitle}</p>
        <p className="demo-banner-desc">{t.demoDesc}</p>
      </div>
      <a
        className="demo-banner-link"
        href="https://github.com/Ceasers/CRProgress#api-token-setup"
        target="_blank"
        rel="noreferrer"
      >
        <span>{t.demoCta}</span>
        <ExternalLink size={13} aria-hidden="true" />
      </a>
    </aside>
  );
}
