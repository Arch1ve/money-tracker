import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TransactionStore } from './store.js';

describe('TransactionStore', () => {
  let dir: string;
  let store: TransactionStore;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'money-tracker-'));
    store = new TransactionStore(join(dir, 'transactions.json'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('starts empty', () => {
    expect(store.list()).toEqual([]);
    expect(store.summary()).toEqual({ income: 0, expenses: 0, balance: 0 });
  });

  it('adds transactions and computes summary', () => {
    store.add({ description: 'Salary', amount: 3000, type: 'income', category: 'Job' });
    store.add({ description: 'Groceries', amount: 200, type: 'expense', category: 'Food' });

    expect(store.list()).toHaveLength(2);
    expect(store.summary()).toEqual({ income: 3000, expenses: 200, balance: 2800 });
  });

  it('removes transactions', () => {
    const t = store.add({ description: 'Coffee', amount: 5, type: 'expense', category: 'Food' });
    expect(store.remove(t.id)).toBe(true);
    expect(store.list()).toHaveLength(0);
    expect(store.remove('missing')).toBe(false);
  });

  it('persists across instances', () => {
    store.add({ description: 'Bonus', amount: 500, type: 'income', category: 'Job' });
    const reopened = new TransactionStore(join(dir, 'transactions.json'));
    expect(reopened.list()).toHaveLength(1);
    expect(reopened.summary().income).toBe(500);
  });
});
