import { compactAmount, niceMax } from '../utils/dates';
import { formatAmount } from '../data/expenses';
import './SpendChart.css';

const WIDTH = 820;
const HEIGHT = 300;
const PADDING = { top: 20, right: 16, bottom: 36, left: 72 };

// Столбцы и линейный график по готовым бакетам { key, label, total }.
function SpendChart({ buckets, chartType }) {
  const innerWidth = WIDTH - PADDING.left - PADDING.right;
  const innerHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const maxValue = niceMax(Math.max(...buckets.map((bucket) => bucket.total), 1));
  const baseY = PADDING.top + innerHeight;
  const slot = innerWidth / Math.max(buckets.length, 1);
  const barWidth = Math.max(3, Math.min(26, slot * 0.62));
  const xCenter = (index) => PADDING.left + slot * index + slot / 2;
  const yOf = (value) => baseY - (value / maxValue) * innerHeight;
  const labelStep = Math.ceil(buckets.length / 10) || 1;

  const points = buckets.map((bucket, index) => [xCenter(index), yOf(bucket.total)]);
  const linePath = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1][0]} ${baseY} L ${points[0][0]} ${baseY} Z`
    : '';

  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue / 4) * index);

  return (
    <svg
      className="spend-chart"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="График расходов за выбранный период"
    >
      <defs>
        <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9F6BFF" />
          <stop offset="100%" stopColor="#7B2FF2" />
        </linearGradient>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(123, 47, 242, 0.28)" />
          <stop offset="100%" stopColor="rgba(123, 47, 242, 0.02)" />
        </linearGradient>
      </defs>

      {ticks.map((value) => (
        <g key={`tick-${value}`}>
          <line
            x1={PADDING.left}
            x2={WIDTH - PADDING.right}
            y1={yOf(value)}
            y2={yOf(value)}
            stroke="#EEEEF2"
            strokeWidth="1"
          />
          <text x={PADDING.left - 12} y={yOf(value) + 4} textAnchor="end" className="chart-axis">
            {compactAmount(value)}
          </text>
        </g>
      ))}

      {chartType === 'bar' ? (
        buckets.map((bucket, index) => {
          const top = yOf(bucket.total);
          const barHeight = Math.max(baseY - top, bucket.total > 0 ? 2 : 0);

          return (
            <rect
              key={bucket.key}
              x={xCenter(index) - barWidth / 2}
              y={baseY - barHeight}
              width={barWidth}
              height={barHeight}
              rx="5"
              fill="url(#barFill)"
            >
              <title>{`${bucket.label}: ${formatAmount(bucket.total)} ₽`}</title>
            </rect>
          );
        })
      ) : (
        <>
          <path d={areaPath} fill="url(#areaFill)" />
          <path
            d={linePath}
            fill="none"
            stroke="#7B2FF2"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {points.map(([x, y], index) => (
            <circle
              key={buckets[index].key}
              cx={x}
              cy={y}
              r="3.5"
              fill="#FFFFFF"
              stroke="#7B2FF2"
              strokeWidth="2"
            >
              <title>{`${buckets[index].label}: ${formatAmount(buckets[index].total)} ₽`}</title>
            </circle>
          ))}
        </>
      )}

      <line
        x1={PADDING.left}
        x2={WIDTH - PADDING.right}
        y1={baseY}
        y2={baseY}
        stroke="#D9D9E0"
        strokeWidth="1.5"
      />

      {buckets.map((bucket, index) => {
        if (index % labelStep !== 0 && index !== buckets.length - 1) return null;

        return (
          <text
            key={`label-${bucket.key}`}
            x={xCenter(index)}
            y={baseY + 22}
            textAnchor="middle"
            className="chart-axis"
          >
            {bucket.label}
          </text>
        );
      })}
    </svg>
  );
}

export default SpendChart;
