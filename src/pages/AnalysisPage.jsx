import { useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import DatePicker from '../components/DatePicker';
import { fetchExpenses } from '../api/expenses';
import {
  CATEGORIES,
  MONTHS_SHORT,
  categoryName,
  dateKey,
  formatAmount,
  formatDate,
  recordsWord,
  toISO,
} from '../data/expenses';
import './AnalysisPage.css';

const DAY_MS = 24 * 60 * 60 * 1000;

const parseISO = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
};
const dumpISO = (date) => toISO(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (iso, days) => {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return dumpISO(date);
};
const diffDays = (from, to) => Math.round((parseISO(to) - parseISO(from)) / DAY_MS);
const startOfMonth = (iso) => `${iso.slice(0, 7)}-01`;
const endOfMonth = (iso) => {
  const date = parseISO(iso);
  return dumpISO(new Date(date.getFullYear(), date.getMonth() + 1, 0));
};
const startOfMonthShifted = (iso, delta) => {
  const date = parseISO(iso);
  return dumpISO(new Date(date.getFullYear(), date.getMonth() + delta, 1));
};

const monthKeysBetween = (from, to) => {
  const keys = [];
  let year = Number(from.slice(0, 4));
  let month = Number(from.slice(5, 7));
  const lastKey = to.slice(0, 7);

  for (;;) {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    keys.push(key);
    if (key >= lastKey) break;

    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return keys;
};

function niceMax(value) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const normalized = value / power;
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const factor = steps.find((step) => normalized <= step) ?? 10;
  return Math.round(factor * power);
}

const compactAmount = (value) => {
  if (value >= 1_000_000) return `${Math.round(value / 100_000) / 10} млн`;
  if (value >= 10_000) return `${Math.round(value / 1000)} тыс`;
  if (value >= 1000) return `${Math.round(value / 100) / 10} тыс`;
  return String(Math.round(value));
};

function SpendChart({ buckets, chartType }) {
  const width = 820;
  const height = 300;
  const padding = { top: 20, right: 16, bottom: 36, left: 72 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const maxValue = niceMax(Math.max(...buckets.map((bucket) => bucket.total), 1));
  const baseY = padding.top + innerHeight;
  const slot = innerWidth / Math.max(buckets.length, 1);
  const barWidth = Math.max(3, Math.min(26, slot * 0.62));
  const xCenter = (index) => padding.left + slot * index + slot / 2;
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
      viewBox={`0 0 ${width} ${height}`}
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
            x1={padding.left}
            x2={width - padding.right}
            y1={yOf(value)}
            y2={yOf(value)}
            stroke="#EEEEF2"
            strokeWidth="1"
          />
          <text x={padding.left - 12} y={yOf(value) + 4} textAnchor="end" className="chart-axis">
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
        x1={padding.left}
        x2={width - padding.right}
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

function AnalysisPage() {
  const [expenses, setExpenses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });
  const [categories, setCategories] = useState([]);
  const [chartType, setChartType] = useState('bar');

  useEffect(() => {
    let active = true;

    fetchExpenses()
      .then((rows) => {
        if (!active) return;

        setExpenses(rows);
        setStatus('ready');

        if (rows.length > 0) {
          const latest = rows.reduce(
            (max, row) => (dateKey(row.date) > max ? dateKey(row.date) : max),
            dateKey(rows[0].date)
          );
          setRange({ from: startOfMonth(latest), to: endOfMonth(latest) });
        } else {
          const iso = dumpISO(new Date());
          setRange({ from: startOfMonth(iso), to: endOfMonth(iso) });
        }
      })
      .catch((loadError) => {
        if (!active) return;
        setError(loadError.message);
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, []);

  const dataBounds = useMemo(() => {
    if (expenses.length === 0) return null;

    return expenses.reduce(
      (acc, expense) => {
        const key = dateKey(expense.date);
        return {
          min: key < acc.min ? key : acc.min,
          max: key > acc.max ? key : acc.max,
        };
      },
      { min: dateKey(expenses[0].date), max: dateKey(expenses[0].date) }
    );
  }, [expenses]);

  const filtered = useMemo(
    () =>
      expenses.filter((expense) => {
        const key = dateKey(expense.date);
        return (
          key >= range.from &&
          key <= range.to &&
          (categories.length === 0 || categories.includes(expense.category))
        );
      }),
    [expenses, range, categories]
  );

  const spanDays = range.from && range.to ? diffDays(range.from, range.to) + 1 : 0;
  const mode = spanDays <= 62 ? 'day' : 'month';

  const buckets = useMemo(() => {
    if (!range.from || !range.to || spanDays < 1) return [];

    const map = new Map();

    if (mode === 'day') {
      for (let index = 0; index < spanDays; index += 1) {
        const date = addDays(range.from, index);
        map.set(date, {
          key: date,
          label: `${date.slice(8)}.${date.slice(5, 7)}`,
          total: 0,
          count: 0,
        });
      }
    } else {
      monthKeysBetween(range.from, range.to).forEach((key) => {
        const month = Number(key.slice(5, 7)) - 1;
        map.set(key, {
          key,
          label: `${MONTHS_SHORT[month]} ${key.slice(2, 4)}`,
          total: 0,
          count: 0,
        });
      });
    }

    filtered.forEach((expense) => {
      const key = mode === 'day' ? dateKey(expense.date) : dateKey(expense.date).slice(0, 7);
      const bucket = map.get(key);
      if (bucket) {
        bucket.total += expense.sum;
        bucket.count += 1;
      }
    });

    return Array.from(map.values());
  }, [filtered, range, spanDays, mode]);

  const total = useMemo(() => filtered.reduce((sum, expense) => sum + expense.sum, 0), [filtered]);

  const categoryBreakdown = useMemo(
    () =>
      CATEGORIES.map((category) => {
        const rows = filtered.filter((expense) => expense.category === category.id);
        return {
          ...category,
          total: rows.reduce((sum, expense) => sum + expense.sum, 0),
          count: rows.length,
        };
      })
        .filter((category) => category.total > 0)
        .sort((a, b) => b.total - a.total),
    [filtered]
  );

  const toggleCategory = (id) => {
    setCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyPreset = (preset) => {
    if (!dataBounds) return;

    if (preset === 'all') {
      setRange({ from: dataBounds.min, to: dataBounds.max });
      return;
    }

    const anchor = range.to || dataBounds.max;

    if (preset === 'month') {
      setRange({ from: startOfMonth(anchor), to: endOfMonth(anchor) });
    }

    if (preset === 'quarter') {
      setRange({ from: startOfMonthShifted(anchor, -2), to: endOfMonth(anchor) });
    }

    if (preset === 'year') {
      const year = anchor.slice(0, 4);
      setRange({ from: `${year}-01-01`, to: `${year}-12-31` });
    }
  };

  const isPresetActive = (preset) => {
    if (!range.from || !range.to) return false;

    const { from, to } = range;
    if (preset === 'month') return from === startOfMonth(to) && to === endOfMonth(to);
    if (preset === 'quarter') return from === startOfMonthShifted(to, -2) && to === endOfMonth(to);
    if (preset === 'year') {
      return from === `${to.slice(0, 4)}-01-01` && to === `${to.slice(0, 4)}-12-31`;
    }
    if (preset === 'all') {
      return Boolean(dataBounds) && from === dataBounds.min && to === dataBounds.max;
    }
    return false;
  };

  const handleFromChange = (value) => {
    setRange((prev) => ({ from: value, to: value > prev.to ? value : prev.to }));
  };

  const handleToChange = (value) => {
    setRange((prev) => ({ from: value < prev.from ? value : prev.from, to: value }));
  };

  return (
    <div className="analysis-page">
      <Header />
      <div className="analysis-container">
        <h1 className="analysis-title">Анализ расходов</h1>

        {status === 'loading' && <p className="analysis-state">Загружаем данные…</p>}
        {status === 'error' && <p className="analysis-state analysis-state--error">{error}</p>}

        {status === 'ready' && (
          <>
            <div className="analysis-filters">
              <div className="filter-group">
                <span className="filter-label">Диапазон дат</span>
                <div className="filter-dates">
                  <div className="filter-date">
                    <span className="filter-date-label">с</span>
                    <DatePicker value={range.from} onChange={handleFromChange} />
                  </div>
                  <div className="filter-date">
                    <span className="filter-date-label">по</span>
                    <DatePicker value={range.to} onChange={handleToChange} />
                  </div>
                </div>
                <div className="filter-presets">
                  <button
                    type="button"
                    className={isPresetActive('month') ? 'is-active' : ''}
                    onClick={() => applyPreset('month')}
                  >
                    Месяц
                  </button>
                  <button
                    type="button"
                    className={isPresetActive('quarter') ? 'is-active' : ''}
                    onClick={() => applyPreset('quarter')}
                  >
                    3 месяца
                  </button>
                  <button
                    type="button"
                    className={isPresetActive('year') ? 'is-active' : ''}
                    onClick={() => applyPreset('year')}
                  >
                    Год
                  </button>
                  <button
                    type="button"
                    className={isPresetActive('all') ? 'is-active' : ''}
                    onClick={() => applyPreset('all')}
                  >
                    Всё время
                  </button>
                </div>
              </div>

              <div className="filter-group">
                <span className="filter-label">Категории</span>
                <div className="filter-chips">
                  <button
                    type="button"
                    className={`filter-chip ${categories.length === 0 ? 'filter-chip--active' : ''}`}
                    onClick={() => setCategories([])}
                  >
                    Все
                  </button>
                  {CATEGORIES.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      className={`filter-chip ${
                        categories.includes(category.id) ? 'filter-chip--active' : ''
                      }`}
                      onClick={() => toggleCategory(category.id)}
                      aria-pressed={categories.includes(category.id)}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="analysis-card">
              <div className="chart-toolbar">
                <div>
                  <p className="chart-range">
                    {formatDate(range.from)} — {formatDate(range.to)}
                    {categories.length > 0
                      ? ` · ${categories.map(categoryName).join(', ')}`
                      : ' · все категории'}
                  </p>
                  <h2 className="chart-total">{formatAmount(total)} ₽</h2>
                </div>

                <div className="view-switch" role="group" aria-label="Вид диаграммы">
                  <button
                    type="button"
                    className={`view-switch__button ${chartType === 'bar' ? 'view-switch__button--active' : ''}`}
                    onClick={() => setChartType('bar')}
                    aria-pressed={chartType === 'bar'}
                  >
                    Столбцы
                  </button>
                  <button
                    type="button"
                    className={`view-switch__button ${chartType === 'line' ? 'view-switch__button--active' : ''}`}
                    onClick={() => setChartType('line')}
                    aria-pressed={chartType === 'line'}
                  >
                    График
                  </button>
                </div>
              </div>

              {filtered.length > 0 ? (
                <>
                  <SpendChart buckets={buckets} chartType={chartType} />
                  <p className="chart-caption">
                    {mode === 'day' ? 'По дням' : 'По месяцам'} · {recordsWord(filtered.length)} ·
                    средний чек {formatAmount(Math.round(total / filtered.length))} ₽ ·{' '}
                    {formatAmount(Math.round(total / Math.max(spanDays, 1)))} ₽ в день
                  </p>
                </>
              ) : (
                <p className="analysis-state">
                  За выбранный период и категории расходов нет — измените диапазон дат.
                </p>
              )}
            </div>

            {categoryBreakdown.length > 0 && (
              <div className="analysis-card">
                <h2 className="breakdown-title">По категориям</h2>
                <ul className="breakdown-list">
                  {categoryBreakdown.map((category) => (
                    <li key={category.id} className="breakdown-item">
                      <span
                        className="breakdown-dot"
                        style={{ backgroundColor: category.color }}
                        aria-hidden="true"
                      />
                      <span className="breakdown-name">{category.name}</span>
                      <span className="breakdown-count">{recordsWord(category.count)}</span>
                      <span className="breakdown-bar">
                        <span
                          className="breakdown-bar-fill"
                          style={{
                            width: `${Math.round((category.total / total) * 100)}%`,
                            backgroundColor: category.color,
                          }}
                        />
                      </span>
                      <span className="breakdown-sum">{formatAmount(category.total)} ₽</span>
                      <span className="breakdown-share">
                        {Math.round((category.total / total) * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default AnalysisPage;
