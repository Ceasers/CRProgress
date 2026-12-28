import { useMemo, useState } from 'react';
import { LineChart } from 'lucide-react';
import type { Dict, Lang } from '../types-ui';
import type { HistoryEntry, LevelDistBucket } from '../types';
import { formatCompact } from '../i18n';

interface ChartsSectionProps {
  t: Dict;
  lang: Lang;
  levelDistribution: LevelDistBucket[];
  historyEntries: HistoryEntry[];
}

type TrendMetric = 'progress' | 'gold' | 'cards';

interface LevelBand {
  key: 'lower' | '12' | '13' | '14' | '15' | '16';
  label: string;
  color: string;
}

function getBandCount(levelCounts: Record<string, number>, key: LevelBand['key']): number {
  if (key === 'lower') {
    let sum = 0;
    for (const [lvlStr, cnt] of Object.entries(levelCounts)) {
      const lvl = Number(lvlStr);
      if (!Number.isNaN(lvl) && lvl <= 11) sum += cnt;
    }
    return sum;
  }
  return levelCounts[key] ?? 0;
}

function LevelCountStackedChart({
  t,
  levelDistribution,
  historyEntries,
}: {
  t: Dict;
  levelDistribution: LevelDistBucket[];
  historyEntries: HistoryEntry[];
}) {
  const allBands: LevelBand[] = useMemo(
    () => [
      { key: 'lower', label: t.levelBandLower, color: '#475569' },
      { key: '12', label: 'Lv.12', color: '#64748b' },
      { key: '13', label: 'Lv.13', color: '#06b6d4' },
      { key: '14', label: 'Lv.14', color: '#3b82f6' },
      { key: '15', label: 'Lv.15', color: '#a855f7' },
      { key: '16', label: 'Lv.16', color: '#f59e0b' },
    ],
    [t.levelBandLower],
  );

  // Build daily points from history entries containing levelCounts; fallback to today's snapshot baseline.
  const series = useMemo(() => {
    const withLevels = historyEntries.filter(
      (e) => e.levelCounts && Object.keys(e.levelCounts).length > 0,
    );
    if (withLevels.length > 0) {
      return withLevels.map((e) => ({
        date: e.date,
        label: e.date.slice(5),
        isDemo: e.isDemo,
        levelCounts: e.levelCounts!,
      }));
    }
    const synthetic: Record<string, number> = {};
    for (const b of levelDistribution) {
      if (b.count > 0) synthetic[String(b.level)] = b.count;
    }
    if (Object.keys(synthetic).length === 0) return [];
    const fallbackDate = historyEntries[historyEntries.length - 1]?.date ?? 'Today';
    return [
      {
        date: fallbackDate,
        label: fallbackDate.length >= 10 ? fallbackDate.slice(5) : fallbackDate,
        isDemo: historyEntries[historyEntries.length - 1]?.isDemo ?? false,
        levelCounts: synthetic,
      },
    ];
  }, [historyEntries, levelDistribution]);

  const activeBands = useMemo(
    () => allBands.filter((band) => series.some((s) => getBandCount(s.levelCounts, band.key) > 0)),
    [allBands, series],
  );

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const effectiveIdx =
    series.length === 0
      ? -1
      : selectedIdx !== null && selectedIdx >= 0 && selectedIdx < series.length
        ? selectedIdx
        : series.length - 1;

  const currentPoint = effectiveIdx >= 0 ? series[effectiveIdx] : null;
  const prevPoint = effectiveIdx >= 1 ? series[effectiveIdx - 1] : null;

  const currentTotal = currentPoint
    ? activeBands.reduce((acc, b) => acc + getBandCount(currentPoint.levelCounts, b.key), 0)
    : 0;

  // SVG dimensions
  const w = 1080;
  const h = 264;
  const pL = 44;
  const pR = 24;
  const pT = 20;
  const pB = 34;
  const plotW = w - pL - pR;
  const plotH = h - pT - pB;

  const maxTotal = useMemo(() => {
    const raw = Math.max(
      1,
      ...series.map((s) =>
        activeBands.reduce((acc, b) => acc + getBandCount(s.levelCounts, b.key), 0),
      ),
    );
    return Math.ceil(raw / 10) * 10;
  }, [series, activeBands]);

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const xFor = (idx: number) =>
    series.length <= 1 ? pL + plotW / 2 : pL + (idx / (series.length - 1)) * plotW;
  const yFor = (val: number) => pT + plotH - (val / maxTotal) * plotH;

  // Precompute stacked cumulative bands (bottom -> top)
  const stacked = useMemo(() => {
    const cumulative = series.map(() => 0);
    return activeBands.map((band) => {
      const points = series.map((s, idx) => {
        const y0 = cumulative[idx];
        const v = getBandCount(s.levelCounts, band.key);
        const y1 = y0 + v;
        cumulative[idx] = y1;
        return { idx, date: s.date, v, y0, y1 };
      });
      return { band, points };
    });
  }, [series, activeBands]);

  const isSingleDay = series.length === 1;

  return (
    <div className="chart-card chart-card-full">
      <div className="chart-head">
        <div>
          <h3 className="chart-title">
            {t.levelTrendTitle}{' '}
            {series.some((s) => s.isDemo) && (
              <span className="tag-pill" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                {t.demoBadge}
              </span>
            )}
          </h3>
          <p className="section-subtitle">{t.levelTrendSubtitle}</p>
        </div>

        {currentPoint && (
          <div className="level-trend-meta">
            <span className="tag-pill" style={{ fontSize: '0.75rem', padding: '2px 10px' }}>
              {currentPoint.date} · {t.totalCardsLabel} {currentTotal}
            </span>
          </div>
        )}
      </div>

      {/* Interactive legend & selected day breakdown (high level -> low level) */}
      {currentPoint && (
        <div className="level-trend-summary" aria-label={t.selectedDateLabel}>
          {[...activeBands].reverse().map((band) => {
            const val = getBandCount(currentPoint.levelCounts, band.key);
            const prevVal = prevPoint ? getBandCount(prevPoint.levelCounts, band.key) : null;
            const delta = prevVal !== null ? val - prevVal : null;
            return (
              <span key={band.key} className="level-chip">
                <span className="legend-dot" style={{ background: band.color }} aria-hidden="true" />
                <span className="level-chip-label">{band.label}</span>
                <strong>{val}</strong>
                {delta !== null && delta !== 0 && (
                  <span className={`level-delta ${delta > 0 ? 'up' : 'down'}`}>
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      )}

      {series.length === 0 ? (
        <p className="section-subtitle">{t.trendEmpty}</p>
      ) : (
        <>
          <svg
            className="svg-chart svg-chart-wide"
            viewBox={`0 0 ${w} ${h}`}
            role="img"
            aria-label={t.levelTrendTitle}
          >
            {/* Grid & Y axis */}
            {yTicks.map((tick) => {
              const val = Math.round(maxTotal * tick);
              const y = yFor(val);
              return (
                <g key={tick}>
                  <line
                    x1={pL}
                    x2={w - pR}
                    y1={y}
                    y2={y}
                    stroke="rgba(148,163,184,0.16)"
                    strokeDasharray={tick === 0 ? undefined : '4 4'}
                  />
                  <text x={pL - 10} y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="11">
                    {val}
                  </text>
                </g>
              );
            })}

            {isSingleDay ? (
              <g>
                {stacked.map(({ band, points }) => {
                  const pt = points[0];
                  const barW = 148;
                  const x = pL + (plotW - barW) / 2;
                  const yTop = yFor(pt.y1);
                  const yBot = yFor(pt.y0);
                  const rectH = Math.max(0, yBot - yTop);
                  return (
                    <g key={band.key}>
                      <title>{`${series[0].date} · ${band.label}: ${pt.v}`}</title>
                      <rect
                        x={x}
                        y={yTop}
                        width={barW}
                        height={rectH}
                        fill={band.color}
                        fillOpacity="0.88"
                        stroke="#0f172a"
                        strokeWidth="1.5"
                        rx="3"
                      />
                      {rectH >= 20 && (
                        <text
                          x={x + barW / 2}
                          y={yTop + rectH / 2 + 4}
                          textAnchor="middle"
                          fill="#f8fafc"
                          fontSize="12"
                          fontWeight="700"
                        >
                          {`${band.label} · ${pt.v}`}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text
                  x={pL + plotW / 2}
                  y={h - 10}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="12"
                  fontWeight="600"
                >
                  {series[0].date}
                </text>
              </g>
            ) : (
              <g>
                {/* Stacked Area Polygons */}
                {stacked.map(({ band, points }) => {
                  const topLine = points
                    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(pt.y1).toFixed(1)}`)
                    .join(' ');
                  const bottomReturn = [...points]
                    .reverse()
                    .map((pt) => `L ${xFor(pt.idx).toFixed(1)} ${yFor(pt.y0).toFixed(1)}`)
                    .join(' ');
                  const areaD = `${topLine} ${bottomReturn} Z`;
                  return (
                    <g key={band.key}>
                      <path d={areaD} fill={band.color} fillOpacity="0.78" />
                      <path
                        d={topLine}
                        fill="none"
                        stroke={band.color}
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}

                {/* Active vertical hairline + dots */}
                {effectiveIdx >= 0 && (
                  <g pointerEvents="none">
                    <line
                      x1={xFor(effectiveIdx)}
                      x2={xFor(effectiveIdx)}
                      y1={pT}
                      y2={pT + plotH}
                      stroke="rgba(248,250,252,0.55)"
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                    />
                    {stacked.map(({ band, points }) => {
                      const pt = points[effectiveIdx];
                      if (!pt || pt.v <= 0) return null;
                      return (
                        <circle
                          key={band.key}
                          cx={xFor(effectiveIdx)}
                          cy={yFor(pt.y1)}
                          r="4"
                          fill={band.color}
                          stroke="#0f172a"
                          strokeWidth="1.8"
                        />
                      );
                    })}
                  </g>
                )}

                {/* X-axis labels */}
                {series.map((s, i) => {
                  const showLabel =
                    series.length <= 12 ||
                    i === 0 ||
                    i === series.length - 1 ||
                    i % Math.ceil(series.length / 8) === 0;
                  if (!showLabel) return null;
                  return (
                    <text
                      key={s.date}
                      x={xFor(i)}
                      y={h - 10}
                      textAnchor="middle"
                      fill={i === effectiveIdx ? '#f8fafc' : '#94a3b8'}
                      fontSize="11"
                      fontWeight={i === effectiveIdx ? '700' : '500'}
                    >
                      {s.label}
                    </text>
                  );
                })}

                {/* Interactive hover/click hit strips */}
                {series.map((s, i) => {
                  const prevX = i === 0 ? pL : (xFor(i - 1) + xFor(i)) / 2;
                  const nextX = i === series.length - 1 ? w - pR : (xFor(i) + xFor(i + 1)) / 2;
                  const summaryTip = [...activeBands]
                    .reverse()
                    .map((b) => `${b.label}: ${getBandCount(s.levelCounts, b.key)}`)
                    .join(' | ');
                  return (
                    <rect
                      key={`hit-${s.date}`}
                      x={prevX}
                      y={pT}
                      width={Math.max(8, nextX - prevX)}
                      height={plotH}
                      fill="transparent"
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setSelectedIdx(i)}
                      onClick={() => setSelectedIdx(i)}
                    >
                      <title>{`${s.date} — ${summaryTip}`}</title>
                    </rect>
                  );
                })}
              </g>
            )}
          </svg>

          {isSingleDay && <p className="trend-hint">{t.levelTrendSingleDayHint}</p>}
        </>
      )}
    </div>
  );
}

export function ChartsSection({ t, lang, levelDistribution, historyEntries }: ChartsSectionProps) {
  const [metric, setMetric] = useState<TrendMetric>('progress');

  // Filter out empty leading levels so chart stays focused (start at lowest non-zero or Lv.9)
  const firstNonZeroIdx = levelDistribution.findIndex((d) => d.count > 0);
  const startIdx = firstNonZeroIdx === -1 ? 8 : Math.min(firstNonZeroIdx, 8);
  const visibleLevels = levelDistribution.slice(startIdx);
  const maxBar = Math.max(1, ...visibleLevels.map((d) => d.count));

  // Level bar chart dimensions
  const barW = 540;
  const barH = 210;
  const padL = 34;
  const padR = 14;
  const padT = 22;
  const padB = 30;
  const plotW = barW - padL - padR;
  const plotH = barH - padT - padB;
  const stepX = plotW / Math.max(1, visibleLevels.length);

  // Trend line chart data
  const series = historyEntries.map((e) => ({
    date: e.date,
    label: e.date.slice(5),
    isDemo: e.isDemo,
    value:
      metric === 'progress'
        ? e.overallProgressPct
        : metric === 'gold'
          ? e.goldNeededToMax
          : e.cardsNeededToMax,
  }));

  const rawMin = series.length ? Math.min(...series.map((s) => s.value)) : 0;
  const rawMax = series.length ? Math.max(...series.map((s) => s.value)) : 100;
  const padVal = rawMax === rawMin ? Math.max(1, rawMax * 0.05) : (rawMax - rawMin) * 0.18;
  const yMin = Math.max(0, rawMin - padVal);
  const yMax = rawMax + padVal;

  const lineW = 540;
  const lineH = 210;
  const lpL = 56;
  const lpR = 20;
  const lpT = 22;
  const lpB = 32;
  const lPlotW = lineW - lpL - lpR;
  const lPlotH = lineH - lpT - lpB;

  const points = series.map((s, idx) => {
    const x = series.length === 1 ? lpL + lPlotW / 2 : lpL + (idx / (series.length - 1)) * lPlotW;
    const ratio = yMax === yMin ? 0.5 : (s.value - yMin) / (yMax - yMin);
    const y = lpT + lPlotH - ratio * lPlotH;
    return { ...s, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length >= 2
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(lpT + lPlotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(lpT + lPlotH).toFixed(1)} Z`
      : '';

  const strokeColor = metric === 'progress' ? '#38bdf8' : metric === 'gold' ? '#fbbf24' : '#c084fc';
  const formatY = (val: number) =>
    metric === 'progress' ? `${val.toFixed(1)}%` : formatCompact(val, lang);

  return (
    <section className="panel" aria-labelledby="charts-heading">
      <div className="section-header">
        <h2 className="section-title" id="charts-heading">
          <LineChart size={18} color="#c084fc" aria-hidden="true" />
          <span>{t.chartsTitle}</span>
        </h2>
      </div>

      <div className="charts-grid">
        {/* Level Distribution Bar Chart */}
        <div className="chart-card">
          <div className="chart-head">
            <h3 className="chart-title">{t.levelDistTitle}</h3>
            <div className="chart-legend">
              <span>
                <span className="legend-dot" style={{ background: '#2563eb' }} aria-hidden="true" />
                {t.levelDistLegendAll}
              </span>
              <span>
                <span className="legend-dot" style={{ background: '#34d399' }} aria-hidden="true" />
                {t.levelDistLegendUp}
              </span>
            </div>
          </div>

          <svg
            className="svg-chart"
            viewBox={`0 0 ${barW} ${barH}`}
            role="img"
            aria-label={t.levelDistTitle}
          >
            {[0, 0.5, 1].map((tick) => {
              const y = padT + plotH * (1 - tick);
              const val = Math.round(maxBar * tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={barW - padR}
                    y1={y}
                    y2={y}
                    stroke="rgba(148,163,184,0.18)"
                    strokeDasharray="3 3"
                  />
                  <text x={padL - 8} y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10">
                    {val}
                  </text>
                </g>
              );
            })}

            {visibleLevels.map((d, i) => {
              const bw = Math.max(14, stepX * 0.64);
              const x = padL + i * stepX + (stepX - bw) / 2;
              const hTotal = (d.count / maxBar) * plotH;
              const hUp = (d.upgradeable / maxBar) * plotH;
              const yTotal = padT + plotH - hTotal;
              const yUp = padT + plotH - hUp;
              const isMax = d.level === 16;

              return (
                <g key={d.level}>
                  <title>{`Lv.${d.level}: ${d.count} cards (${d.upgradeable} upgradeable)`}</title>
                  <rect
                    x={x}
                    y={yTotal}
                    width={bw}
                    height={Math.max(0, hTotal)}
                    rx="4"
                    fill={isMax ? '#f59e0b' : '#2563eb'}
                    opacity="0.88"
                  />
                  {d.upgradeable > 0 && (
                    <rect
                      x={x}
                      y={yUp}
                      width={bw}
                      height={Math.max(0, hUp)}
                      rx="4"
                      fill="#34d399"
                    />
                  )}
                  {d.count > 0 && (
                    <text
                      x={x + bw / 2}
                      y={yTotal - 5}
                      textAnchor="middle"
                      fill={isMax ? '#fde047' : '#e2e8f0'}
                      fontSize="10"
                      fontWeight="700"
                    >
                      {d.count}
                    </text>
                  )}
                  <text
                    x={x + bw / 2}
                    y={barH - 10}
                    textAnchor="middle"
                    fill={isMax ? '#fde047' : '#94a3b8'}
                    fontSize="11"
                    fontWeight={isMax ? '700' : '500'}
                  >
                    {d.level}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Daily Progress Trend Line Chart */}
        <div className="chart-card">
          <div className="chart-head">
            <h3 className="chart-title">
              {t.trendTitle}{' '}
              {series.some((s) => s.isDemo) && (
                <span className="tag-pill" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                  {t.demoBadge}
                </span>
              )}
            </h3>
            <div className="segmented" role="group" aria-label={t.trendTitle}>
              <button
                type="button"
                aria-pressed={metric === 'progress'}
                onClick={() => setMetric('progress')}
              >
                {t.trendMetricProgress}
              </button>
              <button
                type="button"
                aria-pressed={metric === 'gold'}
                onClick={() => setMetric('gold')}
              >
                {t.trendMetricGold}
              </button>
              <button
                type="button"
                aria-pressed={metric === 'cards'}
                onClick={() => setMetric('cards')}
              >
                {t.trendMetricCards}
              </button>
            </div>
          </div>

          {points.length === 0 ? (
            <p className="section-subtitle">{t.trendEmpty}</p>
          ) : (
            <svg
              className="svg-chart"
              viewBox={`0 0 ${lineW} ${lineH}`}
              role="img"
              aria-label={t.trendTitle}
            >
              <defs>
                <linearGradient id={`area-${metric}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((tick) => {
                const y = lpT + lPlotH * (1 - tick);
                const val = yMin + (yMax - yMin) * tick;
                return (
                  <g key={tick}>
                    <line
                      x1={lpL}
                      x2={lineW - lpR}
                      y1={y}
                      y2={y}
                      stroke="rgba(148,163,184,0.18)"
                      strokeDasharray="3 3"
                    />
                    <text x={lpL - 8} y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10">
                      {formatY(val)}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill={`url(#area-${metric})`} />}
              {points.length >= 2 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {points.map((p, i) => {
                const showLabel =
                  points.length <= 8 ||
                  i === 0 ||
                  i === points.length - 1 ||
                  i % Math.ceil(points.length / 6) === 0;
                return (
                  <g key={p.date}>
                    <title>{`${p.date}: ${formatY(p.value)}`}</title>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={i === points.length - 1 ? 5 : 3.5}
                      fill={strokeColor}
                      stroke="#0f172a"
                      strokeWidth="2"
                    />
                    {showLabel && (
                      <text x={p.x} y={lineH - 10} textAnchor="middle" fill="#94a3b8" fontSize="10">
                        {p.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Standalone Full-Width Card Count by Level Stacked Area Chart */}
      <LevelCountStackedChart
        t={t}
        levelDistribution={levelDistribution}
        historyEntries={historyEntries}
      />
    </section>
  );
}
