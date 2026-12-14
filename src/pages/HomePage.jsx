import { useState } from 'react';
import Header from '../components/Header';
import ExpensesTable from '../components/ExpensesTable';
import ExpenseForm from '../components/ExpenseForm';
import { useExpenses } from '../hooks/useExpenses';
import './HomePage.css';

function HomePage() {
  const { expenses, status, error, add, remove } = useExpenses();
  
  const [formOpen, setFormOpen] = useState(false);

  const handleCreate = async (expense) => {
    const result = await add(expense);
    if (result !== false) setFormOpen(false);
    return result;
  };

  return (
    <div className="home-page">
      <Header />
      <div className="home-container">
        <div className="home-head">
          <h1 className="home-title">Мои расходы</h1>
          <button type="button" className="home-new-expense" onClick={() => setFormOpen(true)}>
            <span className="home-new-expense__icon" aria-hidden="true" />
            Новый расход
          </button>
        </div>
        <div className="home-content">
          <ExpensesTable expenses={expenses} status={status} error={error} onDelete={remove} />
          <ExpenseForm onCreate={handleCreate} isOpen={formOpen} onClose={() => setFormOpen(false)} />
        </div>
      </div>
    </div>
  );
}

export default HomePage;
