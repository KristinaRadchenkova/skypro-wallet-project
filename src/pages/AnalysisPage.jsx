import { useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import AnalysisFilters from '../components/AnalysisFilters';
import CategoryBreakdown from '../components/CategoryBreakdown';
import SpendChart from '../components/SpendChart';
import { useExpenses } from '../hooks/useExpenses';
import {
  CATEGORIES,
  MONTHS_SHORT,
  categoryName,
  dateKey,
  formatAmount,
  recordsWord,
} from '../data/expenses';
import {
  addDays,
  dayISO,
  diffDays,
  endOfMonth,
  formatDateRange,
  monthKeysBetween,
  shiftMonths,
  startOfMonth,
} from '../utils/dates';
import './AnalysisPage.css';

const MAX_DAY_MODE_SPAN = 62;

function AnalysisPage() {
  const { expenses, status, error } = useExpenses();
  const [range, setRange] = useState({ from: '', to: '' });
  const [categories, setCategories] = useState([]);
  const [chartType, setChartType] = useState('bar');

  // Начальный диапазон — месяц самой свежей записи (или текущий месяц).
  useEffect(() => {
    if (status !== 'ready' || range.from) return;

    if (expenses.length === 0) {
      const today = dayISO(new Date());
      setRange({ from: startOfMonth(today), to: endOfMonth(today) });
      return;
    }

    const latest = expenses.reduce(
      (max, row) => (dateKey(row.date) > max ? dateKey(row.date) : max),
      dateKey(expenses[0].date)
    );
    setRange({ from: startOfMonth(latest), to: endOfMonth(latest) });
  }, [status, expenses, range.from]);

  const dataBounds = useMemo(() => {
    if (expenses.length === 0) return null;

    return expenses.reduce(
      (acc, expense) => {
        const key = dateKey(expense.date);
        return { min: key < acc.min ? key : acc.min, max: key > acc.max ? key : acc.max };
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
  const mode = spanDays <= MAX_DAY_MODE_SPAN ? 'day' : 'month';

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
      const dayKey = dateKey(expense.date);
      const bucket = map.get(mode === 'day' ? dayKey : dayKey.slice(0, 7));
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
      setRange({ from: shiftMonths(anchor, -2), to: endOfMonth(anchor) });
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
    if (preset === 'quarter') return from === shiftMonths(to, -2) && to === endOfMonth(to);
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
            <AnalysisFilters
              range={range}
              onFromChange={handleFromChange}
              onToChange={handleToChange}
              isPresetActive={isPresetActive}
              onPreset={applyPreset}
              categories={categories}
              onToggleCategory={toggleCategory}
              onResetCategories={() => setCategories([])}
            />

            <div className="analysis-card">
              <div className="chart-toolbar">
                <div>
                  <p className="chart-range">
                    {formatDateRange(range)}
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

            <CategoryBreakdown items={categoryBreakdown} total={total} />
          </>
        )}
      </div>
    </div>
  );
}

export default AnalysisPage;
