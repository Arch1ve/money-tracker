import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { NewTransaction, Transaction } from './types.js';

/**
 * Tiny JSON-file backed store. Intentionally dependency-free so the app runs
 * without any native modules or external database in a dev environment.
 */
export class TransactionStore {
  private readonly filePath: string;
  private transactions: Transaction[] = [];

  constructor(filePath: string) {
    this.filePath = filePath;
    this.load();
  }

  private load(): void {
    if (existsSync(this.filePath)) {
      try {
        const raw = readFileSync(this.filePath, 'utf-8');
        this.transactions = raw.trim() ? (JSON.parse(raw) as Transaction[]) : [];
      } catch {
        this.transactions = [];
      }
    } else {
      this.transactions = [];
    }
  }

  private persist(): void {
    const dir = dirname(this.filePath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(this.filePath, JSON.stringify(this.transactions, null, 2), 'utf-8');
  }

  list(): Transaction[] {
    return [...this.transactions].sort((a, b) => b.date.localeCompare(a.date));
  }

  add(input: NewTransaction): Transaction {
    const transaction: Transaction = {
      id: randomUUID(),
      description: input.description,
      amount: input.amount,
      type: input.type,
      category: input.category,
      date: input.date ?? new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    };
    this.transactions.push(transaction);
    this.persist();
    return transaction;
  }

  remove(id: string): boolean {
    const before = this.transactions.length;
    this.transactions = this.transactions.filter((t) => t.id !== id);
    if (this.transactions.length !== before) {
      this.persist();
      return true;
    }
    return false;
  }

  summary(): { income: number; expenses: number; balance: number } {
    let income = 0;
    let expenses = 0;
    for (const t of this.transactions) {
      if (t.type === 'income') income += t.amount;
      else expenses += t.amount;
    }
    return { income, expenses, balance: income - expenses };
  }
}
