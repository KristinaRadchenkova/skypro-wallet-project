import { useState } from 'react';
import DatePicker from './DatePicker';
import CategoryIcon from './CategoryIcon';
import { CATEGORIES } from '../data/expenses';
import './ExpenseForm.css';

const EMPTY_FORM = { description: '', category: 'food', date: '', sum: '' };

function ExpenseForm({ onCreate, isOpen = false, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const parsedSum = Number(String(form.sum).replace(/[^\d]/g, ''));
  
  const isValid =
    form.description.trim().length >= 1 &&
    Boolean(form.category) &&
    Boolean(form.date) &&
    parsedSum > 0;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isValid || saving) return;

    setSaving(true);
    setError('');

    try {

      const description = form.description.trim();
      await onCreate({
        description: description.length >= 4 ? description : description.padEnd(4, '\u00a0'),
        category: form.category,
        date: form.date,
        sum: parsedSum,
      });
      setForm(EMPTY_FORM);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`new-expense-card ${isOpen ? 'new-expense-card--open' : ''}`} id="new-expense">
      
      <button type="button" className="form-back" onClick={onClose}>
        <span className="form-back__icon" aria-hidden="true" />
        Мои расходы
      </button>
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
            className={`form-input ${form.description ? 'form-input--filled' : ''}`}
            placeholder="Введите описание"
            value={form.description}
            onChange={handleChange}
            autoComplete="off"
          />
        </div>

        <div className="form-group">
          <span className="form-label">Категория</span>
          <div className="category-chips">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                className={`category-chip ${
                  form.category === category.id ? 'category-chip--active' : ''
                }`}
                onClick={() => setForm((prev) => ({ ...prev, category: category.id }))}
                aria-pressed={form.category === category.id}
              >
                <CategoryIcon id={category.id} />
                {category.name}
              </button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <span className="form-label">Дата *</span>
          <DatePicker
            id="expense-date"
            value={form.date}
            placeholder="Введите дату"
            onChange={(iso) => setForm((prev) => ({ ...prev, date: iso }))}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="expense-sum">
            Сумма
          </label>
          <input
            type="text"
            id="expense-sum"
            name="sum"
            inputMode="numeric"
            className={`form-input ${form.sum ? 'form-input--filled' : ''}`}
            placeholder="Введите сумму"
            value={form.sum}
            onChange={handleChange}
            autoComplete="off"
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button
          type="submit"
          className={`submit-button ${!isValid || saving ? 'submit-button--disabled' : ''}`}
          disabled={!isValid || saving}
        >
          {saving ? 'Сохраняем…' : 'Добавить новый расход'}
        </button>
      </form>
    </div>
  );
}

export default ExpenseForm;
