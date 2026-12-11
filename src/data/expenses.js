// Справочники и хелперы для работы с расходами.
//
// Запись хранится в data/accounts/<login>.json в таком виде:
// { "_id": "67e4688c8d573f845a6083f3",
//   "userId": "67e2cba0d743f2b960865bcb",
//   "description": "test1",
//   "category": "joy",
//   "date": "2025-12-11T21:00:00.000Z",
//   "sum": 1 }

export const CATEGORIES = [
  { id: 'food', name: 'Еда', icon: '🍔', color: '#C8B5FF' },
  { id: 'transport', name: 'Транспорт', icon: '', color: '#FFB84D' },
  { id: 'housing', name: 'Жильё', icon: '', color: '#97E7FF' },
  { id: 'joy', name: 'Развлечения', icon: '🎬', color: '#9F9FFF' },
  { id: 'education', name: 'Образование', icon: '', color: '#A5FF8F' },
  { id: 'other', name: 'Другое', icon: '', color: '#FFB8B8' },
];

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id);

export function categoryName(slug) {
  return CATEGORIES.find((category) => category.id === slug)?.name ?? slug;
}

export function categoryColor(slug) {
  return CATEGORIES.find((category) => category.id === slug)?.color ?? '#D1D1D1';
}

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

export const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

const pad = (value) => String(value).padStart(2, '0');

export function toISO(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

// Дата записи приходит ISO-строкой UTC; в интерфейсе показываем локальный день.
export function dateKey(value) {
  if (!value) return '';

  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';

  return toISO(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatDate(value) {
  const key = dateKey(value);
  if (!key) return '';
  const [year, month, day] = key.split('-');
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

const byDateDesc = (a, b) => {
  const left = dateKey(a.date);
  const right = dateKey(b.date);
  if (left === right) return String(b.date).localeCompare(String(a.date));
  return right.localeCompare(left);
};

export function groupExpenses(expenses) {
  const years = new Map();

  expenses.forEach((expense) => {
    const key = dateKey(expense.date);
    if (!key) return;

    const year = Number(key.slice(0, 4));
    const month = Number(key.slice(5, 7)) - 1;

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
    monthGroup.total += expense.sum;
    yearGroup.count += 1;
    yearGroup.total += expense.sum;
  });

  return Array.from(years.values())
    .sort((a, b) => b.year - a.year)
    .map((yearGroup) => ({
      ...yearGroup,
      months: Array.from(yearGroup.months.values())
        .sort((a, b) => b.month - a.month)
        .map((monthGroup) => ({
          ...monthGroup,
          items: [...monthGroup.items].sort(byDateDesc),
        })),
    }));
}
