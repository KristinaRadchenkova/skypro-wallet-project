import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Header from '../components/Header';
import { useAuth } from '../auth/AuthContext';
import '../styles/auth.css';

function LoginPage() {
  const { user, signIn } = useAuth();
  const location = useLocation();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from || '/';

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError('');

    try {
      await signIn(login.trim(), password);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Header showNav={false} />
      <div className="auth-card">
        <div className="auth-card-inner">
          <h1 className="auth-title">Вход</h1>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <input
              type="text"
              className={`auth-input ${login ? 'auth-input--filled' : ''} ${error ? 'auth-input--error' : ''}`}
              placeholder="Логин"
              autoComplete="username"
              value={login}
              onChange={(event) => {
                setLogin(event.target.value);
                setError('');
              }}
            />
            <input
              type="password"
              className={`auth-input ${password ? 'auth-input--filled' : ''} ${error ? 'auth-input--error' : ''}`}
              placeholder="Пароль"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
            />

            {error && (
              <p className="auth-error-message" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className={`auth-button ${submitting || !login || !password ? 'auth-button--disabled' : ''}`}
              disabled={submitting || !login || !password}
            >
              {submitting ? 'Проверяем…' : 'Войти'}
            </button>
          </form>

          <div className="auth-hint">
            <p className="auth-hint-title">Демо-аккаунты</p>
            <p className="auth-hint-text">misha / misha123 — Миша</p>
            <p className="auth-hint-text">anya / anya123 — Аня</p>
          </div>

          <div className="auth-footer">
            <p className="auth-footer-text">Нужно зарегистрироваться?</p>
            <Link to="/register" className="auth-footer-link">
              Регистрируйтесь здесь
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
