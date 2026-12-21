import { formatMoney, monthLabel } from '../utils.js';

export default function SummaryCards({ summary, month }) {
  if (!summary) return <div className="card skeleton" aria-busy="true" />;

  const flow = summary.income + summary.expense;
  const incomeShare = flow ? (summary.income / flow) * 100 : 50;
  const maxCat = summary.expenseByCategory[0]?.total || 1;

  return (
    <section className="summary" aria-label="Summary">
      <div className="card balance-card">
        <p className="label">Current balance</p>
        <p className={`balance ${summary.balance < 0 ? 'neg' : ''}`}>{formatMoney(summary.balance)}</p>
        <p className="muted">Across all transactions</p>
      </div>

      <div className="card month-card">
        <p className="label">{monthLabel(month)}</p>
        <div className="month-figures">
          <div>
            <span className="muted">Income</span>
            <strong className="pos">{formatMoney(summary.income)}</strong>
          </div>
          <div>
            <span className="muted">Expenses</span>
            <strong className="neg">{formatMoney(summary.expense)}</strong>
          </div>
          <div>
            <span className="muted">{summary.net >= 0 ? 'Saved' : 'Overspent'}</span>
            <strong>{formatMoney(Math.abs(summary.net))}</strong>
          </div>
        </div>
        <div className="split-bar" role="img" aria-label={`Income is ${Math.round(incomeShare)}% of money moved`}>
          <span style={{ width: `${incomeShare}%` }} />
        </div>
      </div>

      <div className="card breakdown-card">
        <p className="label">Where the money went</p>
        {summary.expenseByCategory.length === 0 ? (
          <p className="muted">No expenses in this period.</p>
        ) : (
          <ul className="breakdown">
            {summary.expenseByCategory.slice(0, 5).map((c) => (
              <li key={c.name}>
                <div className="breakdown-row">
                  <span>{c.name}</span>
                  <span>{formatMoney(c.total)}</span>
                </div>
                <div className="bar">
                  <span style={{ width: `${(c.total / maxCat) * 100}%`, background: c.color }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
