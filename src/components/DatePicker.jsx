import { useEffect, useRef, useState } from 'react';
import {
  MONTHS,
  WEEKDAYS,
  formatDate,
  getDaysInMonth,
  getFirstWeekdayOffset,
  getTodayISO,
  toISO,
} from '../data/expenses';
import './DatePicker.css';

const YEARS = Array.from({ length: 11 }, (_, i) => 2024 + i);

function splitISO(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month: month - 1, day };
}

function DatePicker({ value, onChange, id }) {
  const [isOpen, setIsOpen] = useState(false);
  const [flipUp, setFlipUp] = useState(false);
  const [view, setView] = useState(() => {
    const base = value ? splitISO(value) : splitISO(getTodayISO());
    return { year: base.year, month: base.month };
  });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);

  const todayISO = getTodayISO();
  const selected = value ? splitISO(value) : null;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const openPopup = () => {
    if (!isOpen) {
      const base = value ? splitISO(value) : splitISO(todayISO);
      setView({ year: base.year, month: base.month });

      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        setFlipUp(spaceBelow < 340 && rect.top > 340);
      }
    }
    setIsOpen((prev) => !prev);
  };

  const selectDay = (day) => {
    onChange(toISO(view.year, view.month, day));
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const stepMonth = (delta) => {
    setView((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const daysInMonth = getDaysInMonth(view.year, view.month);
  const offset = getFirstWeekdayOffset(view.year, view.month);
  const cells = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="date-picker" ref={rootRef}>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        className={`form-input date-picker__trigger ${value ? 'form-input--filled' : ''}`}
        onClick={openPopup}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={value ? `Выбранная дата: ${formatDate(value)}` : 'Выберите дату'}
      >
        <span className="date-picker__value">{value ? formatDate(value) : 'дд.мм.гггг'}</span>
        <span className="date-picker__icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <rect
              x="3"
              y="5"
              width="18"
              height="16"
              rx="3"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path d="M3 10H21" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8 3V7M16 3V7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
      </button>

      {isOpen && (
        <div
          className={`date-picker__popup ${flipUp ? 'date-picker__popup--up' : ''}`}
          role="dialog"
          aria-label="Календарь"
          ref={popupRef}
        >
          <div className="date-picker__header">
            <button
              type="button"
              className="date-picker__nav"
              onClick={() => stepMonth(-1)}
              aria-label="Предыдущий месяц"
            >
              ‹
            </button>

            <div className="date-picker__selects">
              <select
                className="date-picker__select date-picker__select--month"
                value={view.month}
                onChange={(event) =>
                  setView((prev) => ({ ...prev, month: Number(event.target.value) }))
                }
                aria-label="Месяц"
              >
                {MONTHS.map((month, index) => (
                  <option key={month} value={index}>
                    {month}
                  </option>
                ))}
              </select>

              <select
                className="date-picker__select date-picker__select--year"
                value={view.year}
                onChange={(event) =>
                  setView((prev) => ({ ...prev, year: Number(event.target.value) }))
                }
                aria-label="Год"
              >
                {YEARS.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="date-picker__nav"
              onClick={() => stepMonth(1)}
              aria-label="Следующий месяц"
            >
              ›
            </button>
          </div>

          <div className="date-picker__weekdays" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>

          <div className="date-picker__grid" role="grid">
            {cells.map((day, index) => {
              if (!day) {
                return <span key={`empty-${index}`} className="date-picker__day-empty" />;
              }

              const iso = toISO(view.year, view.month, day);
              const isSelected =
                selected &&
                selected.year === view.year &&
                selected.month === view.month &&
                selected.day === day;

              return (
                <button
                  key={iso}
                  type="button"
                  className={[
                    'date-picker__day',
                    isSelected ? 'date-picker__day--selected' : '',
                    iso === todayISO ? 'date-picker__day--today' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => selectDay(day)}
                  aria-label={formatDate(iso)}
                  aria-pressed={Boolean(isSelected)}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="date-picker__footer">
            <button
              type="button"
              className="date-picker__today"
              onClick={() => {
                const base = splitISO(todayISO);
                setView({ year: base.year, month: base.month });
                onChange(todayISO);
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
            >
              Сегодня
            </button>
            {value && (
              <button
                type="button"
                className="date-picker__clear"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                Очистить
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DatePicker;
