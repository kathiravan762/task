# Task Tracker

Express + MongoDB API with a React (Vite) client.

## Setup
Needs Node 20.6+ and a running MongoDB (local or Atlas).

    cd server
    npm install
    cp .env.example .env     # set JWT_SECRET and SEED_PASSWORD
    npm run seed             # optional sample data
    npm run dev

In a second terminal:

    cd client
    npm install
    npm run dev              # http://localhost:5173

Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
After seeding, log in as `demo@example.com` with your `SEED_PASSWORD`.

## API
Task routes need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | /api/auth/register | `{email, password}`, returns `{token, user}` |
| POST | /api/auth/login | Same body and response |
| GET | /api/tasks | `search, status, priority, order=asc\|desc, page, limit (max 50)` |
| GET | /api/tasks/stats | Task count per status (aggregation) |
| POST | /api/tasks | Create a task |
| GET | /api/tasks/:id | Read one task |
| PUT | /api/tasks/:id | Replace a task (omitted optional fields reset to defaults) |
| DELETE | /api/tasks/:id | Delete a task |

Task body: `title` and `dueDate` (YYYY-MM-DD) are required. `description` is optional.
`status` is `todo` (default), `in-progress` or `done`. `priority` is `low`, `medium` (default) or `high`.

Errors look like `{ "error": "Validation failed", "fields": { "title": "..." } }`,
using 400, 401, 404, 409 or 500.

## Decisions
- Ownership is part of every task query. Another user's task returns 404, so its existence is not revealed.
- Indexes: unique `email`; `{owner, dueDate}` for the sorted list; `{owner, status, priority}` for filters.
- Title search is an escaped, case-insensitive substring match. It is simple but does not scale to very large lists.
- Summary counts cover all your tasks, not only the filtered ones.
- The token is kept in localStorage for simplicity. An httpOnly cookie with CSRF protection is safer against XSS.
- In development, Vite proxies `/api`, so CORS is not configured.

## Unfinished
- No automated tests, and the app has not yet been run end to end.
- No login rate limiting, refresh tokens or password reset.
- No lockfiles yet; commit the ones `npm install` creates.
- No production deployment setup.
