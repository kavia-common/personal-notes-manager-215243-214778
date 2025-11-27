import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createNote, deleteNote, listNotes, updateNote } from "./api/client";
import "./index.css";
import "./ocean.css";

// Small helper to format dates
function formatRelative(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

// Toast component
function Toast({ message, type = "info", onClose }) {
  useEffect(() => {
    const t = setTimeout(() => onClose?.(), 3000);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div className={`toast toast-${type}`} role="status" aria-live="polite">
      <span>{message}</span>
      <button aria-label="Close" className="toast-close" onClick={onClose}>
        ✕
      </button>
    </div>
  );
}

// Header with gradient
function Header() {
  return (
    <header className="op-header">
      <div className="op-header-inner">
        <div className="op-brand">
          <div className="op-logo" aria-hidden="true">🗒️</div>
          <div>
            <div className="op-title">Notes</div>
            <div className="op-subtitle">Ocean Professional</div>
          </div>
        </div>
      </div>
    </header>
  );
}

// Sidebar list and controls
function Sidebar({
  notes,
  selectedId,
  onSelect,
  onCreateNew,
  search,
  setSearch,
  loading,
}) {
  const filtered = useMemo(() => {
    const q = (search || "").toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(q) ||
        (n.body || "").toLowerCase().includes(q)
    );
  }, [notes, search]);

  return (
    <aside className="op-sidebar">
      <div className="op-sidebar-controls">
        <div className="op-search">
          <span className="op-search-icon" aria-hidden="true">🔎</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            aria-label="Search notes"
          />
        </div>
        <button className="btn btn-primary" onClick={onCreateNew} disabled={loading}>
          + New Note
        </button>
      </div>
      <div className="op-list" role="list" aria-busy={loading}>
        {loading && <div className="op-list-empty">Loading...</div>}
        {!loading && filtered.length === 0 && (
          <div className="op-list-empty">No notes found</div>
        )}
        {!loading &&
          filtered.map((n) => (
            <button
              key={n.id}
              role="listitem"
              className={`op-list-item ${selectedId === n.id ? "active" : ""}`}
              onClick={() => onSelect(n.id)}
              title={n.title || "Untitled"}
            >
              <div className="op-list-title">{n.title || "Untitled"}</div>
              <div className="op-list-sub">{formatRelative(n.updatedAt)}</div>
            </button>
          ))}
      </div>
    </aside>
  );
}

// Editor/viewer
function Editor({
  note,
  onChange,
  onSave,
  onDelete,
  saving,
  disabled,
}) {
  const [local, setLocal] = useState(note || { title: "", body: "" });
  const saveTimer = useRef(null);

  useEffect(() => {
    setLocal(note || { title: "", body: "" });
  }, [note?.id]);

  const scheduleAutoSave = useCallback(
    (next) => {
      if (!note?.id) return; // only autosave existing notes
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
      saveTimer.current = setTimeout(() => {
        onSave(note.id, next);
      }, 800);
    },
    [note?.id, onSave]
  );

  const handleTitle = (e) => {
    const next = { ...local, title: e.target.value };
    setLocal(next);
    onChange?.(next);
    scheduleAutoSave(next);
  };
  const handleBody = (e) => {
    const next = { ...local, body: e.target.value };
    setLocal(next);
    onChange?.(next);
    scheduleAutoSave(next);
  };

  if (!note) {
    return (
      <div className="op-empty">
        <div className="op-empty-card">
          <div className="op-empty-title">Select a note to view or edit</div>
          <div className="op-empty-sub">Or create a new one using the button on the left.</div>
        </div>
      </div>
    );
  }

  return (
    <section className="op-editor">
      <div className="op-editor-toolbar">
        <div className="op-updated">Updated: {formatRelative(note.updatedAt)}</div>
        <div className="op-toolbar-actions">
          <button
            className="btn btn-secondary"
            onClick={() => onSave(note.id, local)}
            disabled={disabled || saving}
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            className="btn btn-danger"
            onClick={() => {
              if (window.confirm("Delete this note? This action cannot be undone.")) {
                onDelete(note.id);
              }
            }}
            disabled={disabled}
          >
            Delete
          </button>
        </div>
      </div>
      <div className="op-editor-fields">
        <input
          className="op-input title"
          type="text"
          placeholder="Note title"
          value={local.title || ""}
          onChange={handleTitle}
          disabled={disabled}
        />
        <textarea
          className="op-textarea"
          placeholder="Write your note..."
          value={local.body || ""}
          onChange={handleBody}
          disabled={disabled}
        />
      </div>
    </section>
  );
}

// PUBLIC_INTERFACE
export default function NotesApp() {
  /** Main Notes SPA with sidebar and editor, Ocean Professional theme. */
  const [notes, setNotes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Load initial
  useEffect(() => {
    // read selected from query if present
    try {
      const params = new URLSearchParams(window.location.search);
      const qId = params.get("note");
      if (qId) setSelectedId(qId);
    } catch {
      // ignore
    }

    (async () => {
      setLoading(true);
      try {
        const data = await listNotes();
        // Sort by updatedAt desc
        data.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        setNotes(data);
      } catch (e) {
        pushToast(`Failed to load notes: ${e.message || e}`, "error");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selected = useMemo(
    () => notes.find((n) => n.id === selectedId) || null,
    [notes, selectedId]
  );

  const pushToast = (message, type = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSelect = (id) => {
    setSelectedId(id);
    // update query param
    try {
      const params = new URLSearchParams(window.location.search);
      params.set("note", id);
      const url = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState(null, "", url);
    } catch {
      // no-op
    }
  };

  const handleCreate = async () => {
    try {
      setSaving(true);
      const created = await createNote({ title: "Untitled", body: "" });
      setNotes((prev) => [created, ...prev]);
      setSelectedId(created.id);
      pushToast("Note created", "success");
    } catch (e) {
      pushToast(`Failed to create note: ${e.message || e}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleEditorChange = (next) => {
    // update local state for current selected note optimistically
    setNotes((prev) =>
      prev.map((n) => (n.id === selectedId ? { ...n, ...next } : n))
    );
  };

  const handleSave = async (id, next) => {
    try {
      setSaving(true);
      const updated = await updateNote(id, next);
      setNotes((prev) =>
        prev
          .map((n) => (n.id === id ? { ...n, ...updated } : n))
          .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
      );
      pushToast("Saved", "success");
    } catch (e) {
      pushToast(`Save failed: ${e.message || e}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNote(id);
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (selectedId === id) {
        setSelectedId(null);
        const params = new URLSearchParams(window.location.search);
        params.delete("note");
        const url = `${window.location.pathname}?${params.toString()}`;
        window.history.replaceState(null, "", url);
      }
      pushToast("Note deleted", "success");
    } catch (e) {
      pushToast(`Delete failed: ${e.message || e}`, "error");
    }
  };

  return (
    <div className="op-app" style={{ background: "var(--op-bg)" }}>
      <Header />
      <div className="op-shell">
        <Sidebar
          notes={notes}
          selectedId={selectedId}
          onSelect={handleSelect}
          onCreateNew={handleCreate}
          search={search}
          setSearch={setSearch}
          loading={loading}
        />
        <Editor
          note={selected}
          onChange={handleEditorChange}
          onSave={handleSave}
          onDelete={handleDelete}
          saving={saving}
          disabled={loading}
        />
      </div>
      <div className="op-toasts">
        {toasts.map((t) => (
          <Toast
            key={t.id}
            message={t.message}
            type={t.type}
            onClose={() => removeToast(t.id)}
          />
        ))}
      </div>
    </div>
  );
}
