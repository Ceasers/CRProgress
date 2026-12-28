import { useState } from 'react';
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

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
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
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="10"
                  >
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
                  points.length <= 8 || i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 6) === 0;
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
                      <text
                        x={p.x}
                        y={lineH - 10}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="10"
                      >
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
    </section>
  );
}
