import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createApp } from './app.js';
import { TransactionStore } from './store.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataFile = process.env.DATA_FILE ?? resolve(__dirname, '../data/transactions.json');
const port = Number(process.env.PORT ?? 3001);

const store = new TransactionStore(dataFile);
const app = createApp(store);

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`money-tracker API listening on http://localhost:${port} (data: ${dataFile})`);
});
