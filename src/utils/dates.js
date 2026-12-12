// Арифметика по календарным дням для фильтров и графика.
// Все функции работают с «ключом дня» — строкой YYYY-MM-DD в локальном времени.

import { formatDate, toISO } from '../data/expenses';

export const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDay(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function dayISO(date) {
  return toISO(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(iso, days) {
  const date = parseDay(iso);
  date.setDate(date.getDate() + days);
  return dayISO(date);
}

export function diffDays(from, to) {
  return Math.round((parseDay(to) - parseDay(from)) / DAY_MS);
}

export function startOfMonth(iso) {
  return `${iso.slice(0, 7)}-01`;
}

export function endOfMonth(iso) {
  const date = parseDay(iso);
  return dayISO(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

export function shiftMonths(iso, delta) {
  const date = parseDay(iso);
  return dayISO(new Date(date.getFullYear(), date.getMonth() + delta, 1));
}

// Понедельник недели, в которую попадает день.
export function startOfWeek(iso) {
  const date = parseDay(iso);
  const offset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offset);
  return dayISO(date);
}

export function weekKeysBetween(from, to) {
  const keys = [];
  const last = startOfWeek(to);
  let cursor = startOfWeek(from);

  while (cursor <= last) {
    keys.push(cursor);
    cursor = addDays(cursor, 7);
  }

  return keys;
}

export function monthKeysBetween(from, to) {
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
}

// Округление максимума оси до «красивого» числа: 58 000 → 60 000, а не 100 000.
export function niceMax(value) {
  if (value <= 0) return 1;

  const power = 10 ** Math.floor(Math.log10(value));
  const normalized = value / power;
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const factor = steps.find((step) => normalized <= step) ?? 10;

  return Math.round(factor * power);
}

export function formatDateRange(range) {
  return `${formatDate(range.from)} — ${formatDate(range.to)}`;
}

export function compactAmount(value) {
  if (value >= 1_000_000) return `${Math.round(value / 100_000) / 10} млн`;
  if (value >= 10_000) return `${Math.round(value / 1000)} тыс`;
  if (value >= 1000) return `${Math.round(value / 100) / 10} тыс`;
  return String(Math.round(value));
}
