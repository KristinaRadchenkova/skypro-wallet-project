// Тестовые аккаунты и расходы для них.
// Запуск: npm run seed  →  перезаписывает data/users.json и data/accounts/*.json
//
// Миша (misha / misha123) — больше транспорта и жилья.
// Аня  (anya  / anya123)  — больше еды, развлечений и образования.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../server/auth.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const ACCOUNTS_DIR = path.join(DATA_DIR, 'accounts');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const YEAR = 2026;
const PER_MONTH = 90;

const ACCOUNTS = [
  {
    login: 'misha',
    name: 'Миша',
    password: 'misha123',
    seed: 1701,
    plan: [
      ['Еда', 30],
      ['Транспорт', 24],
      ['Жильё', 8],
      ['Развлечения', 8],
      ['Образование', 4],
      ['Другое', 16],
    ],
    multipliers: {
      Еда: 0.9,
      Транспорт: 1.4,
      Жильё: 1.2,
      Развлечения: 0.8,
      Образование: 1,
      Другое: 1.1,
    },
  },
  {
    login: 'anya',
    name: 'Аня',
    password: 'anya123',
    seed: 2402,
    plan: [
      ['Еда', 38],
      ['Транспорт', 14],
      ['Жильё', 5],
      ['Развлечения', 14],
      ['Образование', 7],
      ['Другое', 12],
    ],
    multipliers: {
      Еда: 1.15,
      Транспорт: 0.85,
      Жильё: 1,
      Развлечения: 1.3,
      Образование: 1.4,
      Другое: 0.95,
    },
  },
];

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

    if (category === 'Жильё' && random() < 0.25) {
      amount = (32000 + random() * 12000) * multiplier;
    }

    const pool = DESCRIPTIONS[category];
    const description = pool[Math.floor(random() * pool.length)];

    return {
      id: `${account.login}-${year}-${pad(month + 1)}-${pad(index + 1)}`,
      description,
      category,
      date: `${year}-${pad(month + 1)}-${pad(day)}`,
      amount: Math.round(amount / 10) * 10,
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

fs.mkdirSync(ACCOUNTS_DIR, { recursive: true });

const users = ACCOUNTS.map((account) => {
  const { salt, passwordHash } = hashPassword(account.password);

  return {
    id: `user-${account.login}`,
    login: account.login,
    name: account.name,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
});

fs.writeFileSync(USERS_FILE, `${JSON.stringify(users, null, 2)}\n`, 'utf8');

const legacy = path.join(DATA_DIR, 'expenses.json');
if (fs.existsSync(legacy)) fs.unlinkSync(legacy);

ACCOUNTS.forEach((account) => {
  const expenses = buildYear(account);
  const file = path.join(ACCOUNTS_DIR, `${account.login}.json`);
  fs.writeFileSync(file, `${JSON.stringify(expenses, null, 2)}\n`, 'utf8');

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  console.log(
    `${account.name} (${account.login} / ${account.password}): ${expenses.length} записей, ${total.toLocaleString('ru-RU')} ₽, файл ${path.relative(ROOT, file)}`
  );
});

console.log(`Пользователи: ${users.map((user) => `${user.name} (${user.login})`).join(', ')}`);
console.log(`Ровно ${PER_MONTH} записей в месяц, ${YEAR} год.`);
