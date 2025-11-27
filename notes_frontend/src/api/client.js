//
// Simple API client for Notes CRUD with backend-first strategy and localStorage fallback.
// Reads API base from REACT_APP_API_BASE or REACT_APP_BACKEND_URL; defaults to http://localhost:3001.
// Endpoints expected: GET /notes, POST /notes, PUT /notes/:id, DELETE /notes/:id
//

const API_BASE =
  process.env.REACT_APP_API_BASE ||
  process.env.REACT_APP_BACKEND_URL ||
  "http://localhost:3001";

const NOTES_KEY = "kavia_notes_data_v1";

function isOnline() {
  // We consider online if window.navigator says online; not authoritative, but a hint
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

async function safeFetch(path, options = {}) {
  const url = `${API_BASE}${path}`;
  try {
    const res = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
    }
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return await res.json();
    }
    // If not JSON, return text
    return await res.text();
  } catch (err) {
    throw err;
  }
}

// LocalStorage Helpers
function readLocal() {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    return [];
  }
}

function writeLocal(notes) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

function nowIso() {
  return new Date().toISOString();
}

function generateId() {
  // Simple local id generator when offline
  return `local_${Math.random().toString(36).slice(2)}_${Date.now()}`;
}

// PUBLIC_INTERFACE
export async function listNotes() {
  /** Get notes; use backend if reachable, fallback to localStorage. */
  // Try backend
  try {
    const data = await safeFetch(`/notes`, { method: "GET" });
    if (Array.isArray(data)) {
      writeLocal(data); // keep local in sync as cache
      return data;
    }
    return readLocal();
  } catch (e) {
    // fallback
    return readLocal();
  }
}

// PUBLIC_INTERFACE
export async function createNote(payload) {
  /** Create a note with title/body; backend preferred with fallback. */
  const body = {
    title: payload?.title || "Untitled",
    body: payload?.body || "",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  try {
    const created = await safeFetch(`/notes`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    // Sync local cache
    const cached = readLocal();
    writeLocal([created, ...cached.filter((n) => n.id !== created.id)]);
    return created;
  } catch (e) {
    // offline fallback
    const cached = readLocal();
    const local = { id: generateId(), ...body };
    writeLocal([local, ...cached]);
    return local;
  }
}

// PUBLIC_INTERFACE
export async function updateNote(id, payload) {
  /** Update a note by id with title/body; backend preferred with fallback. */
  const body = {
    ...(payload || {}),
    updatedAt: nowIso(),
  };

  try {
    const updated = await safeFetch(`/notes/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(body),
    });
    // Sync local cache
    const cached = readLocal();
    const merged = cached.map((n) => (n.id === updated.id ? { ...n, ...updated } : n));
    writeLocal(merged);
    return updated;
  } catch (e) {
    // offline fallback
    const cached = readLocal();
    const merged = cached.map((n) =>
      n.id === id ? { ...n, ...body, id } : n
    );
    writeLocal(merged);
    return merged.find((n) => n.id === id);
  }
}

// PUBLIC_INTERFACE
export async function deleteNote(id) {
  /** Delete a note by id; backend preferred with fallback. */
  try {
    await safeFetch(`/notes/${encodeURIComponent(id)}`, { method: "DELETE" });
    const cached = readLocal();
    writeLocal(cached.filter((n) => n.id !== id));
    return true;
  } catch (e) {
    // offline fallback
    const cached = readLocal();
    writeLocal(cached.filter((n) => n.id !== id));
    return true;
  }
}
