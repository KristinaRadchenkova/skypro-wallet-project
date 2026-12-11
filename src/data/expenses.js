// Справочники и хелперы для работы с расходами.
// Сами данные лежат в data/expenses.json и отдаются через /api/expenses (см. vite.config.js).

export const CATEGORIES = [
  { id: 'food', name: 'Еда', icon: '🍔', color: '#C8B5FF' },
  { id: 'transport', name: 'Транспорт', icon: '', color: '#FFB84D' },
  { id: 'housing', name: 'Жильё', icon: '', color: '#97E7FF' },
  { id: 'entertainment', name: 'Развлечения', icon: '🎬', color: '#9F9FFF' },
  { id: 'education', name: 'Образование', icon: '', color: '#A5FF8F' },
  { id: 'other', name: 'Другое', icon: '', color: '#FFB8B8' },
];

export const CATEGORY_NAMES = CATEGORIES.map((category) => category.name);

export const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

export const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

export const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

const pad = (value) => String(value).padStart(2, '0');

export function toISO(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}.${month}.${year}`;
}

export function formatAmount(amount) {
  return Number(amount).toLocaleString('ru-RU');
}

// Русские склонения: 1 запись, 2 записи, 5 записей.
export function plural(count, one, few, many) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

export function recordsWord(count) {
  return `${formatAmount(count)} ${plural(count, 'запись', 'записи', 'записей')}`;
}

export function getTodayISO() {
  const now = new Date();
  return toISO(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

// Смещение первого дня месяца при неделе с понедельника.
export function getFirstWeekdayOffset(year, month) {
  return (new Date(year, month, 1).getDay() + 6) % 7;
}

const compareDesc = (a, b) => Number(b) - Number(a);

export function groupExpenses(expenses) {
  const years = new Map();

  expenses.forEach((expense) => {
    const [yearKey, monthKey] = expense.date.split('-');
    const year = Number(yearKey);
    const month = Number(monthKey) - 1;

    if (!years.has(year)) {
      years.set(year, { year, count: 0, total: 0, months: new Map() });
    }

    const yearGroup = years.get(year);
    if (!yearGroup.months.has(month)) {
      yearGroup.months.set(month, {
        month,
        label: MONTHS[month],
        count: 0,
        total: 0,
        items: [],
      });
    }

    const monthGroup = yearGroup.months.get(month);
    monthGroup.items.push(expense);
    monthGroup.count += 1;
    monthGroup.total += expense.amount;
    yearGroup.count += 1;
    yearGroup.total += expense.amount;
  });

  return Array.from(years.values())
    .sort((a, b) => compareDesc(a.year, b.year))
    .map((yearGroup) => ({
      ...yearGroup,
      months: Array.from(yearGroup.months.values())
        .sort((a, b) => compareDesc(a.month, b.month))
        .map((monthGroup) => ({
          ...monthGroup,
          items: [...monthGroup.items].sort((a, b) =>
            a.date < b.date ? 1 : a.date > b.date ? -1 : 0
          ),
        })),
    }));
}

export function getCategoryTotals(expenses) {
  const totals = Object.fromEntries(CATEGORY_NAMES.map((name) => [name, 0]));
  expenses.forEach((expense) => {
    totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
  });
  return totals;
}
