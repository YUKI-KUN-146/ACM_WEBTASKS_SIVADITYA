import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { currentMonth, formatMoney } from '../utils.js';
import CategoryManager from './CategoryManager.jsx';
import Filters from './Filters.jsx';
import Modal from './Modal.jsx';
import SummaryCards from './SummaryCards.jsx';
import TransactionForm from './TransactionForm.jsx';
import TransactionList from './TransactionList.jsx';

export default function Dashboard({ notify }) {
  const [filters, setFilters] = useState({ month: currentMonth(), type: '', category_id: '' });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // modal state: null | { kind: 'form', txn? } | { kind: 'delete', txn } | { kind: 'categories' }
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadCategories = useCallback(async () => {
    setCategories(await api.getCategories());
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [txns, sum] = await Promise.all([
        api.getTransactions({ ...filters, q: debouncedSearch }),
        api.getSummary(filters.month),
      ]);
      setTransactions(txns);
      setSummary(sum);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, debouncedSearch]);

  useEffect(() => {
    loadCategories().catch((err) => setLoadError(err.message));
  }, [loadCategories]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const changeFilters = (patch) => setFilters((f) => ({ ...f, ...patch }));

  const saveTransaction = async (data) => {
    if (modal.txn) {
      await api.updateTransaction(modal.txn.id, data);
      notify('Transaction updated');
    } else {
      await api.createTransaction(data);
      notify('Transaction added');
    }
    setModal(null);
    await loadData();
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.deleteTransaction(modal.txn.id);
      notify('Transaction deleted');
      setModal(null);
      await loadData();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const categoriesChanged = async () => {
    await loadCategories();
    // a category may have been renamed/recoloured, so refresh the list too
    await loadData();
  };

  return (
    <div className="dashboard">
      <SummaryCards summary={summary} month={filters.month} />

      <Filters
        filters={filters}
        search={search}
        onSearch={setSearch}
        onChange={changeFilters}
        categories={categories}
        onAdd={() => setModal({ kind: 'form' })}
        onManage={() => setModal({ kind: 'categories' })}
      />

      {loadError && (
        <div className="alert" role="alert">
          {loadError}{' '}
          <button type="button" className="link-btn" onClick={loadData}>
            Try again
          </button>
        </div>
      )}

      <TransactionList
        transactions={transactions}
        loading={loading}
        onAdd={() => setModal({ kind: 'form' })}
        onEdit={(txn) => setModal({ kind: 'form', txn })}
        onDelete={(txn) => setModal({ kind: 'delete', txn })}
      />

      {modal?.kind === 'form' && (
        <Modal title={modal.txn ? 'Edit transaction' : 'Add transaction'} onClose={() => setModal(null)}>
          <TransactionForm
            categories={categories}
            initial={modal.txn}
            onSubmit={saveTransaction}
            onCancel={() => setModal(null)}
          />
        </Modal>
      )}

      {modal?.kind === 'delete' && (
        <Modal title="Delete transaction?" onClose={() => setModal(null)}>
          <p>
            This removes the {modal.txn.category_name.toLowerCase()} entry of{' '}
            <strong>{formatMoney(modal.txn.amount)}</strong> and cannot be undone.
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
              Keep it
            </button>
            <button type="button" className="btn btn-danger-solid" onClick={confirmDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete transaction'}
            </button>
          </div>
        </Modal>
      )}

      {modal?.kind === 'categories' && (
        <Modal title="Categories" onClose={() => setModal(null)}>
          <CategoryManager categories={categories} onChanged={categoriesChanged} notify={notify} />
        </Modal>
      )}
    </div>
  );
}
