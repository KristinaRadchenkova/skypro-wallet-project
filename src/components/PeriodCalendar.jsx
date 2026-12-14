import { useEffect, useState } from 'react';
import { MONTHS, WEEKDAYS, getDaysInMonth, getFirstWeekdayOffset, toISO } from '../data/expenses';

function splitKey(key) {
  const [year, month] = key.split('-').map(Number);
  return { year, month: month - 1 };
}

function shiftView(view, delta) {
  const date = new Date(view.year, view.month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

function nextView(view) {
  return shiftView(view, 1);
}

function viewKey({ year, month }) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function MonthGrid({ view, years, from, to, minKey, minDay, maxView, onChange, onPick }) {
  const daysInMonth = getDaysInMonth(view.year, view.month);
  const offset = getFirstWeekdayOffset(view.year, view.month);
  const monthPrefix = viewKey(view);

  const canGoPrev = !minKey || monthPrefix > minKey;
  const canGoNext = !maxView || monthPrefix < maxView;

  const setMonth = (next) => {
    
    if (minKey && viewKey(next) < minKey) {
      onChange(splitKey(minKey));
      return;
    }
    onChange(next);
  };

  return (
    <section className="period-month" data-month={monthPrefix}>
      <div className="period-month__head">
        <button
          type="button"
          className="period-nav"
          onClick={() => setMonth(shiftView(view, -1))}
          disabled={!canGoPrev}
          aria-label="Предыдущий месяц"
        >
          ‹
        </button>

        <select
          className="period-select period-select--month"
          value={view.month}
          onChange={(event) => setMonth({ ...view, month: Number(event.target.value) })}
          aria-label="Месяц"
        >
          {MONTHS.map((month, index) => (
            <option key={month} value={index}>
              {month}
            </option>
          ))}
        </select>

        <select
          className="period-select period-select--year"
          value={view.year}
          onChange={(event) => setMonth({ ...view, year: Number(event.target.value) })}
          aria-label="Год"
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="period-nav"
          onClick={() => setMonth(shiftView(view, 1))}
          disabled={!canGoNext && Boolean(maxView)}
          aria-label="Следующий месяц"
        >
          ›
        </button>
      </div>

      <div className="period-grid">
        {Array.from({ length: offset }, (_, index) => (
          <span key={`pad-${monthPrefix}-${index}`} className="period-day period-day--empty" />
        ))}

        {Array.from({ length: daysInMonth }, (_, index) => {
          const key = toISO(view.year, view.month, index + 1);
          const isDisabled = Boolean(minDay) && key < minDay;
          const isEdge = key === from || key === to;
          const inRange = Boolean(from) && Boolean(to) && key >= from && key <= to;

          return (
            <button
              key={key}
              type="button"
              className={[
                'period-day',
                inRange ? 'period-day--in-range' : '',
                isEdge ? 'period-day--selected' : '',
                isDisabled ? 'period-day--disabled' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onPick(key)}
              disabled={isDisabled}
              aria-pressed={isEdge}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PeriodCalendar({ from, to, bounds, onPickFrom, onPickTo }) {
  const [startView, setStartView] = useState(() => (from ? splitKey(from) : null));
  const [endView, setEndView] = useState(() => (to ? nextView(splitKey(to)) : null));

  useEffect(() => {
    if (from && !startView) setStartView(splitKey(from));
    if (to && !endView) setEndView(nextView(splitKey(to)));
  }, [from, to, startView, endView]);

  useEffect(() => {
    if (!startView || !endView) return;
    if (viewKey(endView) < viewKey(startView)) setEndView(startView);
  }, [startView, endView]);

  if (!startView || !endView) return null;

  const baseYear = Number((bounds?.max || from || '').slice(0, 4)) || new Date().getFullYear();
  const years = Array.from({ length: 12 }, (_, index) => baseYear - 2 + index);
  const extraYears = [startView.year, endView.year].filter((year) => !years.includes(year));
  const yearOptions = [...years, ...extraYears].sort((a, b) => a - b);

  return (
    <div className="period-card">
      <h2 className="card-title">Период</h2>

      <div className="period-weekdays">
        {WEEKDAYS.map((day) => (
          <span key={day} className="period-weekdays__item">
            {day.slice(0, 2)}
          </span>
        ))}
      </div>

      <div className="period-scroll">
        <MonthGrid
          view={startView}
          years={yearOptions}
          from={from}
          to={to}
          maxView={viewKey(endView)}
          onChange={setStartView}
          onPick={onPickFrom}
        />

        <MonthGrid
          view={endView}
          years={yearOptions}
          from={from}
          to={to}
          minKey={viewKey(startView)}
          minDay={from}
          onChange={setEndView}
          onPick={onPickTo}
        />
      </div>
    </div>
  );
}

export default PeriodCalendar;
