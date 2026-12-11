import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import './Header.css';

function Header({ showNav = true }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="header-logo">
          <div className="header-logo-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect width="24" height="24" rx="4" fill="#000000" />
              <path
                d="M7 12L10 15L17 8"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          Skypro.Wallet
        </Link>

        {showNav && user && (
          <nav className="header-nav">
            <Link
              to="/"
              className={`header-link ${location.pathname === '/' ? 'header-link--active' : ''}`}
            >
              Мои расходы
            </Link>
            <Link
              to="/analysis"
              className={`header-link ${location.pathname === '/analysis' ? 'header-link--active' : ''}`}
            >
              Анализ расходов
            </Link>
          </nav>
        )}

        {user ? (
          <div className="header-user">
            <span className="header-user-name">{user.name}</span>
            <button className="header-logout" onClick={handleLogout}>
              Выйти
            </button>
          </div>
        ) : (
          <span className="header-guest">Гость</span>
        )}
      </div>
    </header>
  );
}

export default Header;
