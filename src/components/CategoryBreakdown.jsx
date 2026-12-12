import { formatAmount, recordsWord } from '../data/expenses';

// Доли категорий за выбранный период.
function CategoryBreakdown({ items, total }) {
  if (items.length === 0) return null;

  return (
    <div className="analysis-card">
      <h2 className="breakdown-title">По категориям</h2>
      <ul className="breakdown-list">
        {items.map((category) => {
          const share = Math.round((category.total / total) * 100);

          return (
            <li key={category.id} className="breakdown-item">
              <span
                className="breakdown-dot"
                style={{ backgroundColor: category.color }}
                aria-hidden="true"
              />
              <span className="breakdown-name">{category.name}</span>
              <span className="breakdown-count">{recordsWord(category.count)}</span>
              <span className="breakdown-bar">
                <span
                  className="breakdown-bar-fill"
                  style={{ width: `${share}%`, backgroundColor: category.color }}
                />
              </span>
              <span className="breakdown-sum">{formatAmount(category.total)} ₽</span>
              <span className="breakdown-share">{share}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default CategoryBreakdown;
