import { useCallback, useEffect, useState } from 'react';
import { createExpense, deleteExpense, fetchExpenses } from '../api/expenses';
import { useAuth } from '../auth/AuthContext';

export function useExpenses() {
  const { token } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setError('Нужно войти в аккаунт');
      return undefined;
    }

    let active = true;
    setStatus('loading');
    setError('');

    fetchExpenses(token)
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
  }, [token]);

  const add = useCallback(
    async (payload) => {
      const rows = await createExpense(token, payload);
      setExpenses(rows);
      setStatus('ready');
      return rows;
    },
    [token]
  );

  const remove = useCallback(
    async (id) => {
      try {
        const rows = await deleteExpense(token, id);
        setExpenses(rows);
        setError('');
      } catch (deleteError) {
        setError(deleteError.message);
      }
    },
    [token]
  );

  return { expenses, status, error, add, remove };
}
