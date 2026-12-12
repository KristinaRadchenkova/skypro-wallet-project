import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  categoryName,
  dateKey,
  formatAmount,
  formatDate,
  groupExpenses,
  recordsWord,
} from '../data/expenses';
import './ExpensesTable.css';

// По умолчанию раскрыт только самый свежий месяц, остальные месяцы свёрнуты.
function buildInitialCollapsed(groups) {
  const next = {};
  const latestYear = groups[0];
  if (!latestYear) return next;

  const latestMonth = latestYear.months[0].month;

  groups.forEach((yearGroup) => {
    if (yearGroup.year !== latestYear.year) next[`y-${yearGroup.year}`] = true;
    yearGroup.months.forEach((monthGroup) => {
      const isLatestMonth = yearGroup.year === latestYear.year && monthGroup.month === latestMonth;
      if (!isLatestMonth) next[`m-${yearGroup.year}-${monthGroup.month}`] = true;
    });
  });

  return next;
}

function ExpensesTable({ expenses, status, error, onDelete, reveal }) {
  const [collapsed, setCollapsed] = useState({});
  const [initialized, setInitialized] = useState(false);

  const groups = useMemo(() => groupExpenses(expenses), [expenses]);

  const summary = useMemo(
    () =>
      groups.reduce(
        (acc, yearGroup) => ({
          count: acc.count + yearGroup.count,
          total: acc.total + yearGroup.total,
          months: acc.months + yearGroup.months.length,
        }),
        { count: 0, total: 0, months: 0 }
      ),
    [groups]
  );

  // Первое раскрытие считаем один раз, когда данные пришли.
  useEffect(() => {
    if (status !== 'ready' || initialized) return;
    setCollapsed(buildInitialCollapsed(groups));
    setInitialized(true);
  }, [status, initialized, groups]);

  // После добавления записи раскрываем её месяц.
  useEffect(() => {
    if (!reveal?.date) return;

    const [year, month] = dateKey(reveal.date).split('-');
    setCollapsed((prev) => ({
      ...prev,
      [`y-${year}`]: false,
      [`m-${year}-${Number(month) - 1}`]: false,
    }));
  }, [reveal]);

  const allCollapsed =
    groups.length > 0 &&
    groups.every(
      (yearGroup) =>
        collapsed[`y-${yearGroup.year}`] &&
        yearGroup.months.every((monthGroup) => collapsed[`m-${yearGroup.year}-${monthGroup.month}`])
    );

  const toggleGroup = (key) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAll = () => {
    if (allCollapsed) {
      setCollapsed({});
      return;
    }

    const next = {};
    groups.forEach((yearGroup) => {
      next[`y-${yearGroup.year}`] = true;
      yearGroup.months.forEach((monthGroup) => {
        next[`m-${yearGroup.year}-${monthGroup.month}`] = true;
      });
    });
    setCollapsed(next);
  };

  const isLoading = status === 'loading';

  return (
    <div className="expenses-table-card">
      <div className="table-header">
        <div>
          <h2 className="table-title">Таблица расходов</h2>
          <p className="table-summary">
            {isLoading
              ? 'Загрузка данных…'
              : `${recordsWord(summary.count)} · ${summary.months} мес · ${formatAmount(summary.total)} ₽`}
          </p>
        </div>
        <button
          type="button"
          className="collapse-all"
          onClick={toggleAll}
          disabled={isLoading || groups.length === 0}
        >
          {allCollapsed ? 'Развернуть всё' : 'Свернуть всё'}
        </button>
      </div>

      {status === 'error' && <p className="data-error">{error}</p>}
      {status === 'ready' && error && <p className="data-error">{error}</p>}

      <div className="expenses-table-scroll">
        <table className="expenses-table">
          <colgroup>
            <col />
            <col className="col-category" />
            <col className="col-date" />
            <col className="col-amount" />
            <col className="col-actions" />
          </colgroup>
          <thead>
            <tr>
              <th>Описание</th>
              <th>Категория</th>
              <th>Дата</th>
              <th className="cell-amount">Сумма</th>
              <th aria-label="Действия"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={5} className="table-empty">
                  Загружаем расходы…
                </td>
              </tr>
            )}

            {!isLoading && groups.length === 0 && (
              <tr>
                <td colSpan={5} className="table-empty">
                  Расходов пока нет
                </td>
              </tr>
            )}

            {groups.map((yearGroup) => {
              const yearKey = `y-${yearGroup.year}`;
              const yearCollapsed = Boolean(collapsed[yearKey]);

              return (
                <Fragment key={yearKey}>
                  <tbody>
                    <tr className="group-row group-row--year">
                      <td colSpan={5}>
                        <button
                          type="button"
                          className="group-toggle"
                          onClick={() => toggleGroup(yearKey)}
                          aria-expanded={!yearCollapsed}
                        >
                          <span className="group-caret" aria-hidden="true">
                            {yearCollapsed ? '▸' : '▾'}
                          </span>
                          <span className="group-name">{yearGroup.year} год</span>
                          <span className="group-meta">
                            {yearGroup.months.length} мес · {recordsWord(yearGroup.count)} ·{' '}
                            {formatAmount(yearGroup.total)} ₽
                          </span>
                        </button>
                      </td>
                    </tr>
                  </tbody>

                  {!yearCollapsed &&
                    yearGroup.months.map((monthGroup) => {
                      const monthKey = `m-${yearGroup.year}-${monthGroup.month}`;
                      const monthCollapsed = Boolean(collapsed[monthKey]);

                      return (
                        <tbody key={monthKey}>
                          <tr className="group-row group-row--month">
                            <td colSpan={5}>
                              <button
                                type="button"
                                className="group-toggle group-toggle--month"
                                onClick={() => toggleGroup(monthKey)}
                                aria-expanded={!monthCollapsed}
                              >
                                <span className="group-caret" aria-hidden="true">
                                  {monthCollapsed ? '▸' : '▾'}
                                </span>
                                <span className="group-name">
                                  {monthGroup.label} {yearGroup.year}
                                </span>
                                <span className="group-meta">
                                  {recordsWord(monthGroup.count)} · {formatAmount(monthGroup.total)}{' '}
                                  ₽
                                </span>
                              </button>
                            </td>
                          </tr>

                          {!monthCollapsed &&
                            monthGroup.items.map((expense) => (
                              <tr key={expense._id} className="expense-row">
                                <td className="cell-description">{expense.description}</td>
                                <td className="cell-category">{categoryName(expense.category)}</td>
                                <td className="cell-date">{formatDate(expense.date)}</td>
                                <td className="cell-amount">{formatAmount(expense.sum)} ₽</td>
                                <td className="cell-actions">
                                  <button
                                    type="button"
                                    className="delete-btn"
                                    onClick={() => onDelete(expense._id)}
                                    aria-label={`Удалить расход ${expense.description}`}
                                  >
                                    🗑
                                  </button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      );
                    })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ExpensesTable;
