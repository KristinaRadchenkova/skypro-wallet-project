import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import './LoginPage.css';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Простая валидация: email должен содержать @ и пароль не пустой
    const emailValid = email.includes('@') && email.includes('.');
    
    if (!emailValid || !password) {
      setError(true);
      return;
    }
    
    setError(false);
    navigate('/');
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
              className={`auth-input ${error && !email.includes('@') ? 'auth-input--error' : ''} ${email ? 'auth-input--filled' : ''}`}
              placeholder={error && !email.includes('@') ? 'Эл. почта *' : 'Эл. почта'}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(false);
              }}
            />
            <input
              type="password"
              className={`auth-input ${error && !password ? 'auth-input--error' : ''} ${password ? 'auth-input--filled' : ''}`}
              placeholder={error && !password ? 'Пароль *' : 'Пароль'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(false);
              }}
            />
            
            {error && (
              <p className="auth-error-message">
                Упс! Введенные вами данные некорректны. Введите данные корректно и повторите попытку.
              </p>
            )}
            
            <button 
              type="submit" 
              className={`auth-button ${error ? 'auth-button--disabled' : ''}`}
              disabled={error}
            >
              Войти
            </button>
          </form>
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