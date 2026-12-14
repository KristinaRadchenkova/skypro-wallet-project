import { formatAmount } from '../data/expenses';

const MAX_BAR_HEIGHT = 260;

const LABEL_BREAKS = {
  Транспорт: ['Транс', 'порт'],
  Развлечения: ['Развле', 'чения'],
  Образование: ['Образ', 'ование'],
};

function splitLabel(name) {
  if (LABEL_BREAKS[name]) return LABEL_BREAKS[name];
  if (name.length <= 8) return [name];
  const half = Math.ceil(name.length / 2);
  return [name.slice(0, half), name.slice(half)];
}

function CategoryBarChart({ items }) {
  const max = Math.max(...items.map((item) => item.total), 1);

  return (
    <div className="bar-chart">
      {items.map((item) => {
        const height =
          item.total > 0 ? Math.max(8, Math.round((item.total / max) * MAX_BAR_HEIGHT)) : 3;

        return (
          <div key={item.id} className="bar-chart__item">
            <span className="bar-chart__value">{formatAmount(item.total)} ₽</span>
            <span
              className={`bar-chart__bar ${item.total > 0 ? '' : 'bar-chart__bar--zero'}`}
              style={{ height: `${height}px`, background: item.color }}
            />
            <span className="bar-chart__label" lang="ru">
              {splitLabel(item.name).map((part, index) => (
                <span className="bar-chart__label-part" key={index}>
                  {part}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default CategoryBarChart;
