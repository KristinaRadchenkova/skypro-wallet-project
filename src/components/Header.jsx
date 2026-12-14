import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import logoUrl from '../assets/logo.svg';
import './Header.css';

const PAGES = [
  { to: '/', label: 'Мои расходы' },
  { to: '/analysis', label: 'Анализ расходов' },
];

function renderLabel(label) {
  const parts = label.split(' ');
  return parts.map((part, index) => (
    <span key={index}>
      {index > 0 ? ' ' : null}
      <span className="header-link__part">{part}</span>
    </span>
  ));
}

function Header({ showNav = true }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const current = PAGES.find((page) => page.to === location.pathname) ?? PAGES[0];

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="header-brand" aria-label="Skypro.Wallet — на главную">
          <img className="header-logo" src={logoUrl} alt="Skypro.Wallet" width="144" height="19" />
        </Link>

        {showNav && user && (
          <>
            <nav className="header-nav">
              {PAGES.map((page) => (
                <Link
                  key={page.to}
                  to={page.to}
                  className={`header-link ${location.pathname === page.to ? 'header-link--active' : ''}`}
                >
                  {renderLabel(page.label)}
                </Link>
              ))}
            </nav>

            <div className="header-menu">
              <button
                type="button"
                className="header-menu__toggle"
                aria-expanded={menuOpen}
                aria-haspopup="true"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className="header-menu__label">
                  {current.label.split(' ').map((part, index) => (
                    <span key={index}>
                      {index > 0 ? ' ' : null}
                      <span className="header-menu__label-part">{part}</span>
                    </span>
                  ))}
                </span>
                <span className="header-menu__caret" aria-hidden="true" />
              </button>

              {menuOpen && (
                <ul className="header-menu__list">
                  {PAGES.map((page) => (
                    <li key={page.to}>
                      <Link
                        to={page.to}
                        className={`header-menu__item ${location.pathname === page.to ? 'header-menu__item--active' : ''}`}
                        onClick={() => setMenuOpen(false)}
                      >
                        {page.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <div className="header-right">
          {user ? (
            <button type="button" className="header-logout" onClick={handleLogout}>
              Выйти
            </button>
          ) : (
            <span className="header-guest">Гость</span>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
