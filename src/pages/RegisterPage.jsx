import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Header from '../components/Header';
import { useAuth } from '../auth/AuthContext';
import '../styles/auth.css';

function RegisterPage() {
  const { user, signUp } = useAuth();
  const [name, setName] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError('');

    try {
      await signUp({ name: name.trim(), login: login.trim(), password });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isEmpty = !name.trim() || !login.trim() || !password;

  return (
    <div className="auth-page">
      <Header showNav={false} />
      <div className="auth-card">
        <div className="auth-card-inner">
          <h1 className="auth-title">Регистрация</h1>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <input
              type="text"
              className={`auth-input ${name ? 'auth-input--filled' : ''} ${error ? 'auth-input--error' : ''}`}
              placeholder="Имя"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError('');
              }}
            />
            <input
              type="text"
              className={`auth-input ${login ? 'auth-input--filled' : ''} ${error ? 'auth-input--error' : ''}`}
              placeholder="Логин (латиница, 3–20 символов)"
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
              placeholder="Пароль (от 4 символов)"
              autoComplete="new-password"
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
              className={`auth-button ${submitting || isEmpty ? 'auth-button--disabled' : ''}`}
              disabled={submitting || isEmpty}
            >
              {submitting ? 'Создаём…' : 'Зарегистрироваться'}
            </button>
          </form>

          <div className="auth-footer">
            <p className="auth-footer-text">Уже есть аккаунт?</p>
            <Link to="/login" className="auth-footer-link">
              Войдите здесь
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
