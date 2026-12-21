import { formatDate, formatMoney } from '../utils.js';

export default function TransactionList({ transactions, loading, onEdit, onDelete, onAdd }) {
  if (loading && transactions.length === 0) {
    return <div className="card skeleton tall" aria-busy="true" />;
  }

  if (transactions.length === 0) {
    return (
      <div className="card empty">
        <h3>No transactions found</h3>
        <p className="muted">Nothing matches these filters yet. Add a transaction to get started.</p>
        <button type="button" className="btn btn-primary" onClick={onAdd}>
          Add transaction
        </button>
      </div>
    );
  }

  return (
    <div className={`card list ${loading ? 'is-loading' : ''}`}>
      <div className="list-head" aria-hidden="true">
        <span>Transaction</span>
        <span className="right">Amount</span>
        <span className="right">Balance</span>
        <span />
      </div>
      <ul>
        {transactions.map((t) => (
          <li key={t.id} className="txn">
            <div className="txn-main">
              <span className="dot" style={{ background: t.category_color }} aria-hidden="true" />
              <div>
                <p className="txn-title">{t.category_name}</p>
                <p className="muted txn-sub">
                  {formatDate(t.date)}
                  {t.note ? ` - ${t.note}` : ''}
                </p>
              </div>
            </div>
            <span className={`txn-amount ${t.type === 'income' ? 'pos' : 'neg'}`}>
              {t.type === 'income' ? '+' : '-'}
              {formatMoney(t.amount)}
            </span>
            <span className="txn-balance muted" title="Balance after this transaction">
              {formatMoney(t.balance)}
            </span>
            <div className="txn-actions">
              <button type="button" className="btn btn-small" onClick={() => onEdit(t)}>
                Edit
              </button>
              <button type="button" className="btn btn-small btn-danger" onClick={() => onDelete(t)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
