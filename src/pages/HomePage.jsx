import { useState } from 'react';
import Header from '../components/Header';
import ExpensesTable from '../components/ExpensesTable';
import ExpenseForm from '../components/ExpenseForm';
import { useExpenses } from '../hooks/useExpenses';
import './HomePage.css';

function HomePage() {
  const { expenses, status, error, add, remove } = useExpenses();
  const [reveal, setReveal] = useState(null);

  // После добавления просим таблицу раскрыть месяц новой записи.
  const handleCreate = async (payload) => {
    const created = await add(payload);
    setReveal({ date: created.date, id: created._id });
    return created;
  };

  return (
    <div className="home-page">
      <Header />
      <div className="home-container">
        <h1 className="home-title">Мои расходы</h1>
        <div className="home-content">
          <ExpensesTable
            expenses={expenses}
            status={status}
            error={error}
            onDelete={remove}
            reveal={reveal}
          />
          <ExpenseForm onCreate={handleCreate} />
        </div>
      </div>
    </div>
  );
}

export default HomePage;
