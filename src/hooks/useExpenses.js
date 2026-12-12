import { useCallback, useEffect, useState } from 'react';
import { createExpense, deleteExpense, fetchExpenses } from '../api/expenses';

// Загрузка и изменение расходов текущего аккаунта.
export function useExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchExpenses()
      .then((rows) => {
        if (!active) return;
        setExpenses(rows);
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

  const add = useCallback(async (payload) => {
    const created = await createExpense(payload);
    setExpenses((prev) => [created, ...prev]);
    return created;
  }, []);

  const remove = useCallback(async (id) => {
    try {
      await deleteExpense(id);
      setExpenses((prev) => prev.filter((expense) => expense._id !== id));
      setError('');
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }, []);

  return { expenses, status, error, add, remove };
}
