import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import './RegisterPage.css';

function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const emailValid = email.includes('@') && email.includes('.');
    
    if (!name || !emailValid || !password) {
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
          <h1 className="auth-title">Регистрация</h1>
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <input
              type="text"
              className={'auth-input' + (error && !name ? ' auth-input--error' : '') + (name ? ' auth-input--filled' : '')}
              placeholder={error && !name ? 'Имя *' : 'Имя'}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(false);
              }}
            />
            <input
              type="text"
              className={'auth-input' + (error && !email.includes('@') ? ' auth-input--error' : '') + (email ? ' auth-input--filled' : '')}
              placeholder={error && !email.includes('@') ? 'Эл. почта *' : 'Эл. почта'}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(false);
              }}
            />
            <input
              type="password"
              className={'auth-input' + (error && !password ? ' auth-input--error' : '') + (password ? ' auth-input--filled' : '')}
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
              className={'auth-button' + (error ? ' auth-button--disabled' : '')}
              disabled={error}
            >
              Зарегистрироваться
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