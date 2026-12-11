import { Fragment, useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import DatePicker from '../components/DatePicker';
import { createExpense, deleteExpense, fetchExpenses } from '../api/expenses';
import {
  CATEGORIES,
  categoryName,
  formatAmount,
  formatDate,
  groupExpenses,
  recordsWord,
} from '../data/expenses';
import './HomePage.css';

// По умолчанию раскрыт только самый свежий месяц, остальные месяцы свёрнуты.
function buildInitialCollapsed(expenses) {
  const next = {};
  const groups = groupExpenses(expenses);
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

function HomePage() {
  const [expenses, setExpenses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [collapsed, setCollapsed] = useState({});
  const [formData, setFormData] = useState({
    description: '',
    category: '',
    date: '',
    sum: '',
  });

  useEffect(() => {
    let active = true;

    fetchExpenses()
      .then((rows) => {
        if (!active) return;
        setExpenses(rows);
        setCollapsed(buildInitialCollapsed(rows));
        setStatus('ready');
      })
      .catch((loadError) => {
        if (!active) return;
        setError(loadError.message);
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, []);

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

  const handleDelete = async (id) => {
    setError('');

    try {
      await deleteExpense(id);
      setExpenses((prev) => prev.filter((expense) => expense._id !== id));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (iso) => {
    setFormData((prev) => ({ ...prev, date: iso }));
  };

  const parsedSum = Number(String(formData.sum).replace(/[^\d]/g, ''));
  const isFormValid =
    Boolean(formData.description.trim()) &&
    Boolean(formData.category) &&
    Boolean(formData.date) &&
    parsedSum > 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isFormValid || saving) return;

    setSaving(true);
    setError('');

    try {
      const created = await createExpense({
        description: formData.description.trim(),
        category: formData.category,
        date: formData.date,
        sum: parsedSum,
      });

      const [year, month] = created.date.split('-');
      setExpenses((prev) => [created, ...prev]);
      setCollapsed((prev) => ({
        ...prev,
        [`y-${year}`]: false,
        [`m-${year}-${Number(month) - 1}`]: false,
      }));
      setFormData({ description: '', category: '', date: '', sum: '' });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  const isLoading = status === 'loading';

  return (
    <div className="home-page">
      <Header />
      <div className="home-container">
        <h1 className="home-title">Мои расходы</h1>
        <div className="home-content">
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
                                        {recordsWord(monthGroup.count)} ·{' '}
                                        {formatAmount(monthGroup.total)} ₽
                                      </span>
                                    </button>
                                  </td>
                                </tr>

                                {!monthCollapsed &&
                                  monthGroup.items.map((expense) => (
                                    <tr key={expense._id} className="expense-row">
                                      <td className="cell-description">{expense.description}</td>
                                      <td className="cell-category">
                                        {categoryName(expense.category)}
                                      </td>
                                      <td className="cell-date">{formatDate(expense.date)}</td>
                                      <td className="cell-amount">{formatAmount(expense.sum)} ₽</td>
                                      <td className="cell-actions">
                                        <button
                                          type="button"
                                          className="delete-btn"
                                          onClick={() => handleDelete(expense._id)}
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

          <div className="new-expense-card">
            <h2 className="form-title">Новый расход</h2>
            <form className="expense-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="expense-description">
                  Описание
                </label>
                <input
                  type="text"
                  id="expense-description"
                  name="description"
                  className={`form-input ${formData.description ? 'form-input--filled' : ''}`}
                  placeholder="Пятёрочка"
                  value={formData.description}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <span className="form-label">
                  Категория <span className="required">*</span>
                </span>
                <div className="category-chips">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={`category-chip ${
                        formData.category === cat.id ? 'category-chip--active' : ''
                      }`}
                      onClick={() => setFormData((prev) => ({ ...prev, category: cat.id }))}
                      aria-pressed={formData.category === cat.id}
                    >
                      <span className="category-icon">{cat.icon}</span>
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">
                  Дата <span className="required">*</span>
                </span>
                <DatePicker id="expense-date" value={formData.date} onChange={handleDateChange} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="expense-sum">
                  Сумма <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="expense-sum"
                  name="sum"
                  inputMode="numeric"
                  className={`form-input ${formData.sum ? 'form-input--filled' : ''}`}
                  placeholder="3 500"
                  value={formData.sum}
                  onChange={handleChange}
                />
              </div>

              {status !== 'error' && error && <p className="form-error">{error}</p>}

              <button
                type="submit"
                className={`submit-button ${!isFormValid || saving ? 'submit-button--disabled' : ''}`}
                disabled={!isFormValid || saving}
              >
                {saving ? 'Сохраняем…' : 'Добавить новый расход'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
