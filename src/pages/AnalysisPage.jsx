import { useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import { fetchExpenses } from '../api/expenses';
import {
  CATEGORIES,
  MONTHS,
  MONTHS_GENITIVE,
  WEEKDAYS,
  formatAmount,
  getCategoryTotals,
  getDaysInMonth,
  getFirstWeekdayOffset,
  toISO,
} from '../data/expenses';
import './AnalysisPage.css';

function getLatestCursor(rows) {
  const latest = rows[0];
  const [year, month] = latest.date.split('-').map(Number);
  return { year, month: month - 1 };
}

// День с максимальными тратами — чтобы при открытии диаграмма была показательной.
function getBusiestDay(rows, year, month) {
  const monthKey = toISO(year, month, 1).slice(0, 7);
  const totals = new Map();

  rows
    .filter((expense) => expense.date.startsWith(monthKey))
    .forEach((expense) => {
      const day = Number(expense.date.slice(8));
      totals.set(day, (totals.get(day) || 0) + expense.amount);
    });

  if (totals.size === 0) return 1;
  return [...totals.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

function AnalysisPage() {
  const [expenses, setExpenses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [cursor, setCursor] = useState(null);
  const [selectedDay, setSelectedDay] = useState(1);

  useEffect(() => {
    let active = true;

    fetchExpenses()
      .then((rows) => {
        if (!active) return;
        setExpenses(rows);
        setStatus('ready');

        if (rows.length > 0) {
          const latest = getLatestCursor(rows);
          setCursor(latest);
          setSelectedDay(getBusiestDay(rows, latest.year, latest.month));
        } else {
          const now = new Date();
          setCursor({ year: now.getFullYear(), month: now.getMonth() });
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

  const monthKey = cursor ? toISO(cursor.year, cursor.month, 1).slice(0, 7) : '';
  const daysInMonth = cursor ? getDaysInMonth(cursor.year, cursor.month) : 0;
  const offset = cursor ? getFirstWeekdayOffset(cursor.year, cursor.month) : 0;
  const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);

  const monthExpenses = useMemo(
    () => (monthKey ? expenses.filter((expense) => expense.date.startsWith(monthKey)) : []),
    [expenses, monthKey]
  );

  const daysWithExpenses = useMemo(
    () => new Set(monthExpenses.map((expense) => Number(expense.date.slice(8)))),
    [monthExpenses]
  );

  const monthTotal = useMemo(
    () => monthExpenses.reduce((sum, expense) => sum + expense.amount, 0),
    [monthExpenses]
  );

  const dayExpenses = useMemo(
    () => monthExpenses.filter((expense) => Number(expense.date.slice(8)) === selectedDay),
    [monthExpenses, selectedDay]
  );

  const categoryTotals = useMemo(() => getCategoryTotals(dayExpenses), [dayExpenses]);
  const dayTotal = useMemo(
    () => dayExpenses.reduce((sum, expense) => sum + expense.amount, 0),
    [dayExpenses]
  );
  const maxCategoryAmount = Math.max(...CATEGORIES.map((cat) => categoryTotals[cat.name] || 0), 1);

  const shiftMonth = (delta) => {
    if (!cursor) return;
    const next = new Date(cursor.year, cursor.month + delta, 1);

    setCursor({ year: next.getFullYear(), month: next.getMonth() });
    setSelectedDay(getBusiestDay(expenses, next.getFullYear(), next.getMonth()));
  };

  return (
    <div className="analysis-page">
      <Header />
      <div className="analysis-container">
        <h1 className="analysis-title">Анализ расходов</h1>

        {status === 'loading' && <p className="analysis-state">Загружаем данные…</p>}
        {status === 'error' && <p className="analysis-state analysis-state--error">{error}</p>}

        {status === 'ready' && cursor && (
          <div className="analysis-content">
            {/* Календарь */}
            <div className="calendar-card">
              <h2 className="calendar-title">Период</h2>

              <div className="calendar-nav">
                <button
                  type="button"
                  className="calendar-nav__button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Предыдущий месяц"
                >
                  ‹
                </button>
                <span className="calendar-nav__label">
                  {MONTHS[cursor.month]} {cursor.year}
                </span>
                <button
                  type="button"
                  className="calendar-nav__button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Следующий месяц"
                >
                  ›
                </button>
              </div>

              <div className="calendar-header" aria-hidden="true">
                {WEEKDAYS.map((weekday) => (
                  <span key={weekday}>{weekday}</span>
                ))}
              </div>

              <div className="calendar-grid">
                {Array.from({ length: offset }, (_, index) => (
                  <span key={`empty-${index}`} className="calendar-day-empty" />
                ))}

                {days.map((day) => (
                  <button
                    key={day}
                    type="button"
                    className={[
                      'calendar-day',
                      daysWithExpenses.has(day) ? 'calendar-day--filled' : 'calendar-day--empty',
                      selectedDay === day ? 'calendar-day--active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setSelectedDay(day)}
                    aria-pressed={selectedDay === day}
                    aria-label={`${day} ${MONTHS_GENITIVE[cursor.month]} ${cursor.year}`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              <p className="calendar-note">
                За {MONTHS[cursor.month].toLowerCase()} {cursor.year}: {formatAmount(monthTotal)} ₽
              </p>
            </div>

            {/* Диаграмма */}
            <div className="chart-card">
              <div className="chart-header">
                <h2 className="chart-total">{formatAmount(dayTotal)} ₽</h2>
                <p className="chart-period">
                  Расходы за {selectedDay} {MONTHS_GENITIVE[cursor.month]} {cursor.year}
                </p>
              </div>

              {dayTotal > 0 ? (
                <div className="chart-container">
                  {CATEGORIES.map((category) => {
                    const amount = categoryTotals[category.name] || 0;
                    return (
                      <div key={category.id} className="chart-bar-wrapper">
                        <div
                          className="chart-bar"
                          style={{
                            backgroundColor: amount > 0 ? category.color : 'transparent',
                            height:
                              amount > 0
                                ? `${Math.max((amount / maxCategoryAmount) * 300, 10)}px`
                                : '0px',
                          }}
                        />
                        <div className="chart-label">
                          <span className="chart-amount">{formatAmount(amount)} ₽</span>
                          <span className="chart-category">{category.name}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="chart-empty">В этот день расходов нет — выберите другую дату.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AnalysisPage;
