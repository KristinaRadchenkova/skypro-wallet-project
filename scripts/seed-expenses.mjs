// Тестовые аккаунты и общая коллекция расходов.
// Запуск: npm run seed  →  перезаписывает data/users.json и data/expenses.json
//
// Миша (misha / misha123) — больше транспорта и жилья.
// Аня  (anya  / anya123)  — больше еды, развлечений и образования.
//
// Формат записи (как в образце):
// { "_id": "67e4688c8d573f845a6083f3", "userId": "67e2cba0d743f2b960865bcb",
//   "description": "test1", "category": "joy", "date": "2025-12-11T21:00:00.000Z", "sum": 1 }
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../server/auth.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const EXPENSES_FILE = path.join(DATA_DIR, 'expenses.json');

const YEAR = 2026;
const PER_MONTH = 90;

const ACCOUNTS = [
  {
    login: 'misha',
    name: 'Миша',
    password: 'misha123',
    seed: 1701,
    plan: [
      ['food', 30],
      ['transport', 24],
      ['housing', 8],
      ['joy', 8],
      ['education', 4],
      ['other', 16],
    ],
    multipliers: { food: 0.9, transport: 1.4, housing: 1.2, joy: 0.8, education: 1, other: 1.1 },
  },
  {
    login: 'anya',
    name: 'Аня',
    password: 'anya123',
    seed: 2402,
    plan: [
      ['food', 38],
      ['transport', 14],
      ['housing', 5],
      ['joy', 14],
      ['education', 7],
      ['other', 12],
    ],
    multipliers: { food: 1.15, transport: 0.85, housing: 1, joy: 1.3, education: 1.4, other: 0.95 },
  },
];

const DESCRIPTIONS = {
  food: [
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
  transport: [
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
  housing: [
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
  joy: [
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
  education: [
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
  other: [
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

const AMOUNT_RANGES = {
  food: [180, 3900],
  transport: [90, 2400],
  housing: [700, 9000],
  joy: [300, 6000],
  education: [500, 17000],
  other: [150, 8500],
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

// 24 hex-символа: детерминированно, чтобы пересид давал те же _id.
function makeId(...parts) {
  return crypto.createHash('md5').update(parts.join(':')).digest('hex').slice(0, 24);
}

function buildMonth(year, month, account) {
  const random = mulberry32(account.seed + year * 100 + month + 1);
  const days = daysInMonth(year, month);
  const plan = [];

  account.plan.forEach(([category, count]) => {
    for (let i = 0; i < count; i += 1) plan.push(category);
  });

  for (let i = plan.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }

  return plan.map((category, index) => {
    const day = 1 + ((index + Math.floor(random() * 3)) % days);
    const [min, max] = AMOUNT_RANGES[category];
    const multiplier = account.multipliers[category] ?? 1;
    let amount = (min + random() * (max - min)) * multiplier;

    if (category === 'housing' && random() < 0.25) {
      amount = (32000 + random() * 12000) * multiplier;
    }

    const pool = DESCRIPTIONS[category];
    const description = pool[Math.floor(random() * pool.length)];

    return {
      _id: makeId(account.login, year, month + 1, index + 1),
      userId: account.userId,
      description,
      category,
      date: new Date(year, month, day).toISOString(),
      sum: Math.round(amount / 10) * 10,
    };
  });
}

function buildYear(account) {
  const expenses = [];
  for (let month = 0; month < 12; month += 1) {
    expenses.push(...buildMonth(YEAR, month, account));
  }
  return expenses.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

fs.mkdirSync(DATA_DIR, { recursive: true });

const users = ACCOUNTS.map((account) => {
  const { salt, passwordHash } = hashPassword(account.password);

  return {
    _id: makeId('user', account.login),
    login: account.login,
    name: account.name,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
});

fs.writeFileSync(USERS_FILE, `${JSON.stringify(users, null, 2)}\n`, 'utf8');

// Одна общая коллекция: записи обоих аккаунтов в одном массиве, различаются userId.
const collection = [];

ACCOUNTS.forEach((account, index) => {
  const user = users[index];
  const expenses = buildYear({ ...account, userId: user._id });
  collection.push(...expenses);

  const total = expenses.reduce((sum, expense) => sum + expense.sum, 0);
  console.log(
    `${user.name} (${account.login} / ${account.password}): ${expenses.length} записей, ${total.toLocaleString('ru-RU')} ₽, userId ${user._id}`
  );
});

collection.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
fs.writeFileSync(EXPENSES_FILE, `${JSON.stringify(collection, null, 2)}\n`, 'utf8');

// Старый формат с файлом на аккаунт больше не нужен.
const legacyDir = path.join(DATA_DIR, 'accounts');
if (fs.existsSync(legacyDir)) fs.rmSync(legacyDir, { recursive: true, force: true });

console.log(`Всего в data/expenses.json: ${collection.length} записей.`);
console.log(`Ровно ${PER_MONTH} записей в месяц на аккаунт, ${YEAR} год.`);
console.log('Поля записи: _id, userId, description, category, date, sum.');
