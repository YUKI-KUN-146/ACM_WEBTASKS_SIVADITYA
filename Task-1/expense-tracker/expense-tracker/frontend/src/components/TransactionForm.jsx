import { useState } from 'react';
import { today } from '../utils.js';

export default function TransactionForm({ categories, initial, onSubmit, onCancel }) {
  const editing = Boolean(initial);
  const [type, setType] = useState(initial?.type || 'expense');
  const [form, setForm] = useState({
    category_id: initial ? String(initial.category_id) : '',
    amount: initial ? String(initial.amount) : '',
    date: initial?.date || today(),
    note: initial?.note || '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const options = categories.filter((c) => c.type === type);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const changeType = (t) => {
    setType(t);
    setForm((f) => ({ ...f, category_id: '' }));
  };

  const validate = () => {
    const errs = {};
    const amount = Number(form.amount);
    if (!form.amount || !Number.isFinite(amount) || amount <= 0) errs.amount = 'Enter an amount greater than 0.';
    else if (Math.round(amount * 100) / 100 !== amount) errs.amount = 'Use at most 2 decimal places.';
    if (!form.category_id) errs.category_id = 'Choose a category.';
    if (!form.date) errs.date = 'Pick a date.';
    if (form.note.length > 255) errs.note = 'Notes can be up to 255 characters.';
    return errs;
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await onSubmit({
        amount: Number(form.amount),
        category_id: Number(form.category_id),
        date: form.date,
        note: form.note.trim(),
      });
    } catch (err) {
      setErrors(err.details || {});
      setFormError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="form">
      {formError && <div className="alert" role="alert">{formError}</div>}

      <div className="segmented" role="group" aria-label="Transaction type">
        {['expense', 'income'].map((t) => (
          <button
            key={t}
            type="button"
            className={type === t ? `active ${t}` : ''}
            aria-pressed={type === t}
            onClick={() => changeType(t)}
          >
            {t === 'expense' ? 'Expense' : 'Income'}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="t-amount">Amount</label>
        <input
          id="t-amount"
          inputMode="decimal"
          type="number"
          step="0.01"
          min="0"
          value={form.amount}
          onChange={set('amount')}
          autoFocus
        />
        {errors.amount && <span className="field-error">{errors.amount}</span>}
      </div>

      <div className="field">
        <label htmlFor="t-cat">Category</label>
        <select id="t-cat" value={form.category_id} onChange={set('category_id')}>
          <option value="">Choose a category</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {errors.category_id && <span className="field-error">{errors.category_id}</span>}
      </div>

      <div className="field">
        <label htmlFor="t-date">Date</label>
        <input id="t-date" type="date" value={form.date} onChange={set('date')} />
        {errors.date && <span className="field-error">{errors.date}</span>}
      </div>

      <div className="field">
        <label htmlFor="t-note">Note (optional)</label>
        <input id="t-note" maxLength={255} value={form.note} onChange={set('note')} placeholder="e.g. Lunch with team" />
        {errors.note && <span className="field-error">{errors.note}</span>}
      </div>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving...' : editing ? 'Save changes' : 'Add transaction'}
        </button>
      </div>
    </form>
  );
}
