import cors from 'cors';
import express, { type Express } from 'express';
import { TransactionStore } from './store.js';
import type { NewTransaction, TransactionType } from './types.js';

const VALID_TYPES: TransactionType[] = ['income', 'expense'];

function validate(body: unknown): { ok: true; value: NewTransaction } | { ok: false; error: string } {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, error: 'Request body must be a JSON object' };
  }
  const b = body as Record<string, unknown>;

  if (typeof b.description !== 'string' || b.description.trim() === '') {
    return { ok: false, error: 'description is required' };
  }
  if (typeof b.amount !== 'number' || Number.isNaN(b.amount) || b.amount <= 0) {
    return { ok: false, error: 'amount must be a positive number' };
  }
  if (typeof b.type !== 'string' || !VALID_TYPES.includes(b.type as TransactionType)) {
    return { ok: false, error: "type must be 'income' or 'expense'" };
  }
  if (typeof b.category !== 'string' || b.category.trim() === '') {
    return { ok: false, error: 'category is required' };
  }
  const date = typeof b.date === 'string' && b.date.trim() !== '' ? b.date : undefined;

  return {
    ok: true,
    value: {
      description: b.description.trim(),
      amount: b.amount,
      type: b.type as TransactionType,
      category: b.category.trim(),
      date,
    },
  };
}

export function createApp(store: TransactionStore): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/transactions', (_req, res) => {
    res.json({ transactions: store.list(), summary: store.summary() });
  });

  app.post('/api/transactions', (req, res) => {
    const result = validate(req.body);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    const created = store.add(result.value);
    res.status(201).json(created);
  });

  app.delete('/api/transactions/:id', (req, res) => {
    const removed = store.remove(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.status(204).end();
  });

  return app;
}
