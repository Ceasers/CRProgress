import type { CardItem } from '../types';

const FALLBACK_ASSET_BASE = 'https://royaleapi.github.io/cr-api-assets/cards-150';

const SLUG_OVERRIDES: Record<string, string> = {
  'P.E.K.K.A': 'pekka',
  'Mini P.E.K.K.A': 'mini-pekka',
};

export function toCardAssetSlug(name: string): string {
  const clean = name.trim();
  if (!clean) return '';
  if (SLUG_OVERRIDES[clean]) return SLUG_OVERRIDES[clean];
  return clean
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Returns ordered image candidates with automatic fallback:
 * 1. Official evolution icon (if unlocked)
 * 2. RoyaleAPI evolution icon (if unlocked)
 * 3. Official base icon (from Supercell API)
 * 4. RoyaleAPI base icon (GitHub Pages CDN)
 */
export function getCardImageCandidates(card: CardItem): string[] {
  const slug = toCardAssetSlug(card.name);
  const list: string[] = [];
  const push = (url: string | null | undefined) => {
    if (url && !list.includes(url)) list.push(url);
  };

  if (card.evolutionUnlocked) {
    push(card.evolutionIconUrl);
    if (slug) push(`${FALLBACK_ASSET_BASE}/${slug}-ev1.png`);
  }
  push(card.iconUrl);
  if (slug) push(`${FALLBACK_ASSET_BASE}/${slug}.png`);
  return list;
}
