import { useCallback, useEffect, useState } from 'react';
import { tokenStore } from './api.js';
import AuthPage from './components/AuthPage.jsx';
import Dashboard from './components/Dashboard.jsx';
import Navbar from './components/Navbar.jsx';
import Toast from './components/Toast.jsx';

const readJSON = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

export default function App() {
  const [user, setUser] = useState(() => (tokenStore.get() ? readJSON('et_user') : null));
  const [theme, setTheme] = useState(
    () =>
      localStorage.getItem('et_theme') ||
      (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('et_theme', theme);
  }, [theme]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem('et_user');
    setUser(null);
  }, []);

  useEffect(() => {
    const onExpired = () => {
      logout();
      notify('Your session expired. Log in again.', 'error');
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [logout, notify]);

  const handleAuth = ({ token, user: u }) => {
    tokenStore.set(token);
    localStorage.setItem('et_user', JSON.stringify(u));
    setUser(u);
  };

  return (
    <>
      <Navbar
        user={user}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onLogout={logout}
      />
      <main className="container">
        {user ? <Dashboard notify={notify} /> : <AuthPage onAuth={handleAuth} />}
      </main>
      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}
