import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { TransactionStore } from './store.js';

describe('API', () => {
  let dir: string;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'money-tracker-api-'));
    app = createApp(new TransactionStore(join(dir, 'transactions.json')));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('creates and lists a transaction', async () => {
    const create = await request(app)
      .post('/api/transactions')
      .send({ description: 'Salary', amount: 3000, type: 'income', category: 'Job' });
    expect(create.status).toBe(201);
    expect(create.body.id).toBeTruthy();

    const list = await request(app).get('/api/transactions');
    expect(list.status).toBe(200);
    expect(list.body.transactions).toHaveLength(1);
    expect(list.body.summary.balance).toBe(3000);
  });

  it('rejects invalid input', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .send({ description: '', amount: -5, type: 'nope', category: '' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('deletes a transaction', async () => {
    const create = await request(app)
      .post('/api/transactions')
      .send({ description: 'Coffee', amount: 4, type: 'expense', category: 'Food' });
    const del = await request(app).delete(`/api/transactions/${create.body.id}`);
    expect(del.status).toBe(204);

    const list = await request(app).get('/api/transactions');
    expect(list.body.transactions).toHaveLength(0);
  });
});
