import { useState } from 'react';
import Header from '../components/Header';
import './HomePage.css';

const categories = [
  { id: 'food', name: 'Еда', icon: '🍔' },
  { id: 'transport', name: 'Транспорт', icon: '' },
  { id: 'housing', name: 'Жильё', icon: '' },
  { id: 'entertainment', name: 'Развлечения', icon: '🎬' },
  { id: 'education', name: 'Образование', icon: '' },
  { id: 'other', name: 'Другое', icon: '' },
];

const initialExpenses = [
  { id: 1, description: 'Пятёрочка', category: 'Еда', date: '03.07.2024', amount: 3500 },
  { id: 2, description: 'Яндекс Такси', category: 'Транспорт', date: '03.07.2024', amount: 730 },
  { id: 3, description: 'Аптека Вита', category: 'Другое', date: '03.07.2024', amount: 1200 },
  { id: 4, description: 'Бургер Кинг', category: 'Еда', date: '03.07.2024', amount: 950 },
  { id: 5, description: 'Деливери', category: 'Еда', date: '02.07.2024', amount: 1320 },
  { id: 6, description: 'Кофейня №1', category: 'Еда', date: '02.07.2024', amount: 400 },
  { id: 7, description: 'Перекресток', category: 'Еда', date: '29.06.2024', amount: 2360 },
  { id: 8, description: 'Лукойл', category: 'Транспорт', date: '29.06.2024', amount: 1000 },
  { id: 9, description: 'Летуаль', category: 'Другое', date: '29.06.2024', amount: 4300 },
];

function HomePage() {
  const [expenses, setExpenses] = useState(initialExpenses);
  const [formData, setFormData] = useState({
    description: '',
    category: '',
    date: '',
    amount: ''
  });

  const handleDelete = (id) => {
    setExpenses(expenses.filter((exp) => exp.id !== id));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCategorySelect = (categoryName) => {
    setFormData(prev => ({ ...prev, category: categoryName }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.description && formData.category && formData.date && formData.amount) {
      const newExpense = {
        id: Date.now(),
        description: formData.description,
        category: formData.category,
        date: formData.date,
        amount: Number(formData.amount),
      };
      setExpenses([newExpense, ...expenses]);
      setFormData({ description: '', category: '', date: '', amount: '' });
    }
  };

  const isFormValid = formData.description && formData.category && formData.date && formData.amount;

  return (
    <div className="home-page">
      <Header />
      <div className="home-container">
        <h1 className="home-title">Мои расходы</h1>
        <div className="home-content">
          <div className="expenses-table-card">
            <h2 className="table-title">Таблица расходов</h2>
            <table className="expenses-table">
              <thead>
                <tr>
                  <th>Описание</th>
                  <th>Категория</th>
                  <th>Дата</th>
                  <th>Сумма</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td>{exp.description}</td>
                    <td>{exp.category}</td>
                    <td>{exp.date}</td>
                    <td>{exp.amount.toLocaleString()} ₽</td>
                    <td>
                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(exp.id)}
                      >
                        🗑
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="new-expense-card">
            <h2 className="form-title">Новый расход</h2>
            <form className="expense-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Описание</label>
                <input
                  type="text"
                  name="description"
                  className={`form-input ${formData.description ? 'form-input--filled' : ''}`}
                  placeholder="Пятёрочка"
                  value={formData.description}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Категория <span className="required">*</span></label>
                <div className="category-chips">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={`category-chip ${formData.category === cat.name ? 'category-chip--active' : ''}`}
                      onClick={() => handleCategorySelect(cat.name)}
                    >
                      <span className="category-icon">{cat.icon}</span>
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Дата <span className="required">*</span></label>
                <input
                  type="text"
                  name="date"
                  className={`form-input ${formData.date ? 'form-input--filled' : ''}`}
                  placeholder="04.07.2024"
                  value={formData.date}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Сумма <span className="required">*</span></label>
                <input
                  type="text"
                  name="amount"
                  className={`form-input ${formData.amount ? 'form-input--filled' : ''}`}
                  placeholder="3 500"
                  value={formData.amount}
                  onChange={handleChange}
                />
              </div>

              <button 
                type="submit" 
                className={`submit-button ${!isFormValid ? 'submit-button--disabled' : ''}`}
                disabled={!isFormValid}
              >
                Добавить новый расход
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;