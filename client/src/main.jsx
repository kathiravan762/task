import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './AuthPage.jsx';
import TasksPage from './TasksPage.jsx';
import './styles.css';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const login = (value) => { localStorage.setItem('token', value); setToken(value); };
  const logout = () => { localStorage.removeItem('token'); setToken(null); };
  const auth = (mode) =>
    token ? <Navigate to="/" replace /> : <AuthPage key={mode} mode={mode} onLogin={login} />;

  return (
    <Routes>
      <Route path="/login" element={auth('login')} />
      <Route path="/register" element={auth('register')} />
      <Route path="/" element={token ? <TasksPage onLogout={logout} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
