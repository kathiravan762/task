import { useEffect, useState } from 'react';
import { api } from './api.js';
import TaskForm from './TaskForm.jsx';

const LABELS = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };

export default function TasksPage({ onLogout }) {
  const [query, setQuery] = useState({ search: '', status: '', priority: '', order: 'asc', page: 1 });
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new task
  const [version, setVersion] = useState(0); // bump to reload
  const [removing, setRemoving] = useState(null); // id of the card sliding away

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError('');
    // Short delay so typing in search doesn't send a request per key.
    const timer = setTimeout(async () => {
      try {
        const [list, counts] = await Promise.all([
          api(`/tasks?${new URLSearchParams(query)}`, { signal }),
          api('/tasks/stats', { signal }),
        ]);
        if (query.page > list.pages) return setQuery({ ...query, page: list.pages });
        setData(list);
        setStats(counts);
      } catch (err) {
        if (signal.aborted) return;
        setError(err.message);
      }
      setLoading(false);
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, version]);

  const reload = () => setVersion((v) => v + 1);
  const filter = (name) => (e) => setQuery({ ...query, [name]: e.target.value, page: 1 });

  async function remove(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api(`/tasks/${task._id}`, { method: 'DELETE' });
      // Let the card slide out before fetching the new list.
      setRemoving(task._id);
      setTimeout(reload, 250);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main>
      <header>
        <h1>Task Tracker</h1>
        <button className="plain" onClick={onLogout}>Log out</button>
      </header>

      {stats && (
        <dl className="summary">
          {Object.entries(LABELS).map(([key, label]) => (
            // A new key makes the number pop whenever the count changes.
            <div key={key}><dt>{label}</dt><dd key={stats[key]}>{stats[key]}</dd></div>
          ))}
        </dl>
      )}

      {editing ? (
        <TaskForm key={editing._id || 'new'} task={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }} />
      ) : (
        <button onClick={() => setEditing({})}>Add task</button>
      )}

      <div className="row filters">
        <input aria-label="Search by title" placeholder="Search by title" value={query.search} onChange={filter('search')} />
        <select aria-label="Status" value={query.status} onChange={filter('status')}>
          <option value="">All statuses</option>
          {Object.entries(LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select aria-label="Priority" value={query.priority} onChange={filter('priority')}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <select aria-label="Sort" value={query.order} onChange={filter('order')}>
          <option value="asc">Due soonest</option>
          <option value="desc">Due latest</option>
        </select>
      </div>

      {error && <p className="error" role="alert">{error} <button className="plain" onClick={reload}>Retry</button></p>}
      {loading && <p role="status" className="loading">Fetching your tasks…</p>}

      {!error && data && (
        <>
          {data.tasks.length === 0 && <p>{loading ? '' : 'Nothing here yet. Add a task, or try different filters.'}</p>}
          <ul>
            {data.tasks.map((task, index) => (
              <li key={task._id}
                className={`${task.priority} ${removing === task._id ? 'leaving' : ''}`}
                style={{ animationDelay: removing === task._id ? '0ms' : `${index * 40}ms` }}>
                <div>
                  <strong>{task.title}</strong>
                  <p>{task.description}</p>
                  <small>{LABELS[task.status]}, {task.priority} priority, due {task.dueDate.slice(0, 10)}</small>
                </div>
                <div className="row">
                  <button className="plain" onClick={() => { setEditing(task); window.scrollTo(0, 0); }}>Edit</button>
                  <button className="plain" onClick={() => remove(task)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
          <nav className="row">
            <button className="plain" disabled={data.page <= 1} onClick={() => setQuery({ ...query, page: data.page - 1 })}>Previous</button>
            <span>Page {data.page} of {data.pages} ({data.total} tasks)</span>
            <button className="plain" disabled={data.page >= data.pages} onClick={() => setQuery({ ...query, page: data.page + 1 })}>Next</button>
          </nav>
        </>
      )}
    </main>
  );
}
