import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';

export default function AuthPage({ mode, onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = Object.fromEntries(new FormData(event.target));
      const { token } = await api(`/auth/${mode}`, { method: 'POST', body });
      onLogin(token);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="narrow">
      <h1>{isLogin ? 'Welcome back' : 'Let’s get you set up'}</h1>
      <form onSubmit={submit} className="panel">
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password
          <input name="password" type="password" minLength={8} maxLength={72} required
            autoComplete={isLogin ? 'current-password' : 'new-password'} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
      </form>
      <p>
        {isLogin ? <Link to="/register">Create an account</Link> : <Link to="/login">I already have an account</Link>}
      </p>
    </main>
  );
}
