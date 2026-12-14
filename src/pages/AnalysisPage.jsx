import { useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import PeriodCalendar from '../components/PeriodCalendar';
import CategoryBarChart from '../components/CategoryBarChart';
import { useExpenses } from '../hooks/useExpenses';
import { CATEGORIES, MONTHS_GENITIVE, dateKey, formatAmount } from '../data/expenses';
import './AnalysisPage.css';

function humanDate(key, withYear = true) {
  const [year, month, day] = key.split('-').map(Number);
  const label = `${day} ${MONTHS_GENITIVE[month - 1]}`;
  return withYear ? `${label} ${year}` : label;
}

function AnalysisPage() {
  const { expenses, status, error } = useExpenses();
  const [range, setRange] = useState({ from: '', to: '' });
  
  const [periodOpen, setPeriodOpen] = useState(false);

  const bounds = useMemo(() => {
    if (expenses.length === 0) {
      const today = dateKey(new Date().toISOString());
      return { min: today, max: today };
    }

    return expenses.reduce(
      (acc, expense) => {
        const key = dateKey(expense.date);
        return { min: key < acc.min ? key : acc.min, max: key > acc.max ? key : acc.max };
      },
      { min: dateKey(expenses[0].date), max: dateKey(expenses[0].date) }
    );
  }, [expenses]);

  useEffect(() => {
    if (status !== 'ready' || range.from) return;
    setRange({ from: bounds.max, to: bounds.max });
  }, [status, bounds.max, range.from]);

  
  
  const pickFrom = (key) => {
    setRange((prev) => ({ from: key, to: key > prev.to ? key : prev.to }));
  };

  const pickTo = (key) => {
    setRange((prev) => (key < prev.from ? prev : { ...prev, to: key }));
  };

  const filtered = useMemo(
    () =>
      expenses.filter((expense) => {
        const key = dateKey(expense.date);
        return key >= range.from && key <= range.to;
      }),
    [expenses, range]
  );

  const total = useMemo(() => filtered.reduce((sum, expense) => sum + expense.sum, 0), [filtered]);

  const categoryTotals = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        ...category,
        total: filtered
          .filter((expense) => expense.category === category.id)
          .reduce((sum, expense) => sum + expense.sum, 0),
      })),
    [filtered]
  );

  const isSingleDay = range.from === range.to;
  const caption = isSingleDay
    ? `Расходы за ${humanDate(range.from)}`
    : `Расходы за ${humanDate(range.from)} — ${humanDate(range.to)}`;

  return (
    <div className="analysis-page">
      <Header />
      <div className="analysis-container">
        <h1 className="analysis-title">Анализ расходов</h1>

        {status === 'loading' && <p className="analysis-state">Загружаем данные…</p>}
        {status === 'error' && <p className="analysis-state analysis-state--error">{error}</p>}

        {status === 'ready' && (
          <div className={`analysis-content ${periodOpen ? 'analysis-content--period-open' : ''}`}>
            <PeriodCalendar
              from={range.from}
              to={range.to}
              bounds={bounds}
              onPickFrom={pickFrom}
              onPickTo={pickTo}
            />

            <div className="analysis-summary-card">
              <h2 className="analysis-total">{formatAmount(total)} ₽</h2>
              <p className="analysis-caption">{caption}</p>

              <CategoryBarChart items={categoryTotals} />

              {filtered.length === 0 && (
                <p className="analysis-note">
                  За выбранный период расходов нет — выберите другой день на календаре.
                </p>
              )}

              <button
                type="button"
                className="analysis-period-button"
                onClick={() => setPeriodOpen((open) => !open)}
                aria-expanded={periodOpen}
              >
                {periodOpen ? 'Скрыть календарь' : 'Выбрать другой период'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AnalysisPage;
