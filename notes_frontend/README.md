# Notes Frontend (Ocean Professional)

A modern single-page notes application with a left sidebar and main editor/viewer. Styled using the Ocean Professional theme (primary #2563EB, secondary/success #F59E0B, error #EF4444, light background).

## Features

- Single-page layout
  - Sidebar: search/filter and list notes (title + updated time)
  - Main: edit/view selected note (title + body)
- CRUD operations:
  - Create new note
  - Edit title/body (plain text)
  - Auto-save on typing pause and explicit Save button
  - Delete note with confirmation
- Connection to backend via REST
  - GET /notes, POST /notes, PUT /notes/:id, DELETE /notes/:id
  - Backend-first; falls back to localStorage if backend not reachable
- URL persistence
  - Selected note id stored in query param ?note=<id>
- Responsive design, subtle shadows, rounded corners, gradient header
- Toast notifications for success/errors

## Environment Variables

The API base URL is derived in this order:
1. `REACT_APP_API_BASE`
2. `REACT_APP_BACKEND_URL`
3. default `http://localhost:3001`

Copy `.env.example` to `.env` and adjust:
```
REACT_APP_API_BASE=http://localhost:3001
REACT_APP_BACKEND_URL=
REACT_APP_FRONTEND_URL=http://localhost:3000
```

## Running Locally

1. Install dependencies:
   ```
   npm install
   ```
2. Start the app:
   ```
   npm start
   ```
   App runs at http://localhost:3000

3. Backend (optional but recommended): ensure an Express server exposes:
   - GET `/notes`
   - POST `/notes`
   - PUT `/notes/:id`
   - DELETE `/notes/:id`

If the backend is not running, the UI still works using localStorage.

## Code Structure

- `src/api/client.js` — API client with backend-first logic and local fallback
- `src/NotesApp.js` — Main SPA (sidebar + editor + toasts)
- `src/ocean.css` — Theme and component styles
- `src/App.js` — Renders NotesApp

## Tests

Default CRA tests are included. You can run:
```
npm test
```

## Build

```
npm run build
```
