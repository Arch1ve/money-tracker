import type { Summary, Transaction, TransactionType } from './types';

export interface NewTransaction {
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  date?: string;
}

interface TransactionsResponse {
  transactions: Transaction[];
  summary: Summary;
}

export async function fetchTransactions(): Promise<TransactionsResponse> {
  const res = await fetch('/api/transactions');
  if (!res.ok) throw new Error('Failed to load transactions');
  return res.json();
}

export async function createTransaction(input: NewTransaction): Promise<Transaction> {
  const res = await fetch('/api/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? 'Failed to create transaction');
  }
  return res.json();
}

export async function deleteTransaction(id: string): Promise<void> {
  const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete transaction');
}
