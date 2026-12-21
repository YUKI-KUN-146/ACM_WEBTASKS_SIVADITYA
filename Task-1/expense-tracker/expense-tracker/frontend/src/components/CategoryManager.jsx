import { useState } from 'react';
import { api } from '../api.js';

const blank = { name: '', type: 'expense', color: '#6366f1' };

export default function CategoryManager({ categories, onChanged, notify }) {
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setForm(blank);
    setEditingId(null);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Enter a category name.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editingId) {
        await api.updateCategory(editingId, form);
        notify('Category updated');
      } else {
        await api.createCategory(form);
        notify('Category added');
      }
      reset();
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setForm({ name: c.name, type: c.type, color: c.color });
    setError('');
  };

  const remove = async (c) => {
    setError('');
    try {
      await api.deleteCategory(c.id);
      notify('Category deleted');
      if (editingId === c.id) reset();
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="cat-manager">
      <form onSubmit={submit} className="cat-form" noValidate>
        <input
          aria-label="Category name"
          placeholder="Category name"
          maxLength={50}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <select
          aria-label="Category type"
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        >
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <input
          type="color"
          aria-label="Category colour"
          value={form.color}
          onChange={(e) => setForm({ ...form, color: e.target.value })}
        />
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {editingId ? 'Save' : 'Add'}
        </button>
        {editingId && (
          <button type="button" className="btn btn-ghost" onClick={reset}>
            Cancel
          </button>
        )}
      </form>

      {error && <div className="alert" role="alert">{error}</div>}

      <ul className="cat-list">
        {categories.map((c) => (
          <li key={c.id}>
            <span className="dot" style={{ background: c.color }} aria-hidden="true" />
            <span className="cat-name">{c.name}</span>
            <span className={`tag ${c.type}`}>{c.type}</span>
            <button type="button" className="btn btn-small" onClick={() => startEdit(c)}>
              Edit
            </button>
            <button type="button" className="btn btn-small btn-danger" onClick={() => remove(c)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
