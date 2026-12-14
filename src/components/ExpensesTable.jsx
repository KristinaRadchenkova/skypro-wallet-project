import { useMemo } from 'react';
import { categoryName, dateKey, formatAmount, formatDate } from '../data/expenses';
import './ExpensesTable.css';

function cleanDescription(value) {
  return String(value).replace(/\u00a0/g, ' ').trimEnd();
}

function ExpensesTable({ expenses, status, error, onDelete }) {
  const rows = useMemo(
    () =>
      [...expenses].sort((a, b) => {
        const left = dateKey(a.date);
        const right = dateKey(b.date);
        if (left === right) return String(b._id).localeCompare(String(a._id));
        return right.localeCompare(left);
      }),
    [expenses]
  );

  return (
    <div className="expenses-table-card">
      <h2 className="table-card-title">Таблица расходов</h2>
      {error && <p className="data-error">{error}</p>}

      <div className="expenses-table-scroll">
        <div className="expenses-head" role="row">
          <span role="columnheader">Описание</span>
          <span role="columnheader">Категория</span>
          <span role="columnheader">Дата</span>
          <span role="columnheader">Сумма</span>
          <span role="columnheader" className="visually-hidden">
            Действия
          </span>
        </div>

        <div className="rows" role="table" aria-label="Расходы">
          {status === 'loading' && <p className="table-empty">Загружаем расходы…</p>}

          {status !== 'loading' && rows.length === 0 && (
            <p className="table-empty">Расходов пока нет</p>
          )}

          {status !== 'loading' &&
            rows.map((expense) => (
              <div key={expense._id} className="expense-row" role="row">
                <span role="cell" className="cell-description">
                  {cleanDescription(expense.description)}
                </span>
                <span role="cell" className="cell-category">
                  {categoryName(expense.category)}
                </span>
                <span role="cell" className="cell-date">
                  {formatDate(expense.date)}
                </span>
                <span role="cell" className="cell-amount">
                  {formatAmount(expense.sum)} ₽
                </span>
                <span role="cell" className="cell-actions">
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => onDelete(expense._id)}
                    aria-label={`Удалить расход ${expense.description}`}
                  >
                    <span className="delete-icon" aria-hidden="true" />
                  </button>
                </span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

export default ExpensesTable;
