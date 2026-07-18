import { useEffect, useState, type FormEvent } from 'react';
import {
  createTransaction,
  deleteTransaction,
  fetchTransactions,
  type NewTransaction,
} from './api';
import type { Summary, Transaction, TransactionType } from './types';

const CATEGORIES = ['Job', 'Food', 'Housing', 'Transport', 'Entertainment', 'Health', 'Other'];

const emptyForm: NewTransaction = {
  description: '',
  amount: 0,
  type: 'expense',
  category: 'Food',
};

function formatCurrency(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary>({ income: 0, expenses: 0, balance: 0 });
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('Food');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const data = await fetchTransactions();
      setTransactions(data.transactions);
      setSummary(data.summary);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsedAmount = Number(amount);
    if (!description.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a description and a positive amount.');
      return;
    }
    try {
      await createTransaction({ ...emptyForm, description, amount: parsedAmount, type, category });
      setDescription('');
      setAmount('');
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await deleteTransaction(id);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Money Tracker</h1>
        <p className="subtitle">Track your income and expenses</p>
      </header>

      <section className="cards">
        <div className="card income">
          <span className="card-label">Income</span>
          <span className="card-value">{formatCurrency(summary.income)}</span>
        </div>
        <div className="card expense">
          <span className="card-label">Expenses</span>
          <span className="card-value">{formatCurrency(summary.expenses)}</span>
        </div>
        <div className="card balance">
          <span className="card-label">Balance</span>
          <span className="card-value">{formatCurrency(summary.balance)}</span>
        </div>
      </section>

      <form className="form" onSubmit={handleSubmit}>
        <input
          aria-label="Description"
          placeholder="Description (e.g. Coffee)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          aria-label="Amount"
          type="number"
          min="0"
          step="0.01"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <select aria-label="Type" value={type} onChange={(e) => setType(e.target.value as TransactionType)}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button type="submit">Add</button>
      </form>

      {error && <p className="error">{error}</p>}

      <section className="list">
        <h2>Transactions</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : transactions.length === 0 ? (
          <p className="muted">No transactions yet. Add your first one above.</p>
        ) : (
          <ul>
            {transactions.map((t) => (
              <li key={t.id} className={`row ${t.type}`}>
                <div className="row-main">
                  <span className="row-desc">{t.description}</span>
                  <span className="row-meta">
                    {t.category} · {t.date}
                  </span>
                </div>
                <span className="row-amount">
                  {t.type === 'expense' ? '-' : '+'}
                  {formatCurrency(t.amount)}
                </span>
                <button className="delete" aria-label={`Delete ${t.description}`} onClick={() => handleDelete(t.id)}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
