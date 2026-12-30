export async function api(path, { method = 'GET', body, signal } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(`/api${path}`, {
    method,
    signal,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  if (res.status === 401 && token) {
    localStorage.removeItem('token');
    window.location.assign('/login');
  }
  const details = Object.values(data.fields || {}).join('. ');
  throw new Error(details || data.error || 'Cannot reach the server. Try again.');
}
