export default function Filters({ filters, search, onSearch, onChange, categories, onAdd, onManage }) {
  const visibleCategories = filters.type
    ? categories.filter((c) => c.type === filters.type)
    : categories;

  return (
    <div className="toolbar">
      <div className="filters">
        <div className="field">
          <label htmlFor="f-month">Month</label>
          <input
            id="f-month"
            type="month"
            value={filters.month}
            onChange={(e) => onChange({ month: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="f-type">Type</label>
          <select
            id="f-type"
            value={filters.type}
            onChange={(e) => onChange({ type: e.target.value, category_id: '' })}
          >
            <option value="">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-cat">Category</label>
          <select
            id="f-cat"
            value={filters.category_id}
            onChange={(e) => onChange({ category_id: e.target.value })}
          >
            <option value="">All categories</option>
            {visibleCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field field-grow">
          <label htmlFor="f-search">Search</label>
          <input
            id="f-search"
            type="search"
            placeholder="Notes or category"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="toolbar-actions">
        <button type="button" className="btn btn-ghost" onClick={onManage}>
          Categories
        </button>
        <button type="button" className="btn btn-primary" onClick={onAdd}>
          Add transaction
        </button>
      </div>
    </div>
  );
}
