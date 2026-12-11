// Генератор тестовых расходов на 2026 год.
// Запуск: npm run seed  →  перезаписывает data/expenses.json (1080 записей, ровно 90 в месяц).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const YEAR = 2026;
const DB_FILE = fileURLToPath(new URL('../data/expenses.json', import.meta.url));

const DESCRIPTIONS = {
  Еда: [
    'Пятёрочка',
    'Магнит',
    'ВкусВилл',
    'Перекрёсток',
    'Лента',
    'Ашан',
    'Дикси',
    'Самокат',
    'Купер',
    'Бургер Кинг',
    'Додо Пицца',
    'Вкусно — и точка',
    'Кофейня №1',
    'Шоколадница',
    'Столовая №1',
    'Деливери',
    'Теремок',
    'Фермерский рынок',
    'Хлеб и Молоко',
    'Суши Wok',
  ],
  Транспорт: [
    'Яндекс Такси',
    'Ситидрайв',
    'Метро',
    'Лукойл',
    'Газпромнефть',
    'РЖД',
    'Аэрофлот',
    'Делимобиль',
    'Тройка',
    'Такси Максим',
    'Парковка',
    'Автобус №12',
    'S7 Airlines',
    'BlaBlaCar',
  ],
  Жильё: [
    'Аренда квартиры',
    'ЖКХ',
    'Электричество',
    'Газ',
    'Интернет',
    'Управляющая компания',
    'Водоснабжение',
    'Ремонт сантехники',
    'Мебель',
    'Клининг',
  ],
  Развлечения: [
    'Кино Октябрь',
    'Театр',
    'Концерт',
    'Steam',
    'Кинопоиск',
    'Боулинг',
    'Каток',
    'Парк развлечений',
    'Музей',
    'Бассейн',
    'Фитнес',
    'Настольные игры',
  ],
  Образование: [
    'Skypro',
    'Stepik',
    'Coursera',
    'Книги',
    'Онлайн-курс',
    'Репетитор по английскому',
    'Учебники',
    'Библиотека',
    'Kontur.Школа',
  ],
  Другое: [
    'Аптека Вита',
    'Стоматология',
    'Летуаль',
    'Wildberries',
    'Ozon',
    'Яндекс Маркет',
    'Салон красоты',
    'Барбершоп',
    'Зоомагазин',
    'Подписка',
    'Цветы',
    'Химчистка',
    'Медцентр',
  ],
};

const MONTH_PLAN = [
  ['Еда', 36],
  ['Транспорт', 18],
  ['Другое', 16],
  ['Развлечения', 9],
  ['Жильё', 6],
  ['Образование', 5],
];

const AMOUNT_RANGES = {
  Еда: [180, 3900],
  Транспорт: [90, 2400],
  Жильё: [700, 9000],
  Развлечения: [300, 6000],
  Образование: [500, 17000],
  Другое: [150, 8500],
};

function mulberry32(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (value) => String(value).padStart(2, '0');
const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();

function buildMonth(year, month) {
  const random = mulberry32(year * 100 + month + 1);
  const days = daysInMonth(year, month);
  const plan = [];

  MONTH_PLAN.forEach(([category, count]) => {
    for (let i = 0; i < count; i += 1) plan.push(category);
  });

  for (let i = plan.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }

  return plan.map((category, index) => {
    const day = 1 + ((index + Math.floor(random() * 3)) % days);
    const [min, max] = AMOUNT_RANGES[category];
    let amount = min + random() * (max - min);

    if (category === 'Жильё' && random() < 0.25) {
      amount = 32000 + random() * 12000;
    }

    amount = Math.round(amount / 10) * 10;

    const pool = DESCRIPTIONS[category];
    const description = pool[Math.floor(random() * pool.length)];

    return {
      id: `${year}-${pad(month + 1)}-${pad(index + 1)}`,
      description,
      category,
      date: `${year}-${pad(month + 1)}-${pad(day)}`,
      amount,
    };
  });
}

const expenses = [];
for (let month = 0; month < 12; month += 1) {
  expenses.push(...buildMonth(YEAR, month));
}

expenses.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
fs.writeFileSync(DB_FILE, `${JSON.stringify(expenses, null, 2)}\n`, 'utf8');

const perMonth = {};
expenses.forEach((expense) => {
  const key = expense.date.slice(0, 7);
  perMonth[key] = (perMonth[key] || 0) + 1;
});

console.log(`Записано: ${DB_FILE}`);
console.log(`Всего записей: ${expenses.length}`);
console.log(
  `По месяцам: ${Object.entries(perMonth)
    .map(([k, v]) => `${k}:${v}`)
    .join(' ')}`
);
console.log(`Сумма: ${expenses.reduce((sum, expense) => sum + expense.amount, 0)} ₽`);
