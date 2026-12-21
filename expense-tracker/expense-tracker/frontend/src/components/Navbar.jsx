export default function Navbar({ user, theme, onToggleTheme, onLogout }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">L</span>
          <span>Ledgerly</span>
        </div>
        <div className="navbar-actions">
          {user && <span className="nav-user">{user.name}</span>}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          {user && (
            <button type="button" className="btn btn-ghost" onClick={onLogout}>
              Log out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
