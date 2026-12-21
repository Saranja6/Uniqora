import 'dotenv/config';
import express from 'express';
import { sql } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import { apiRouter } from '../src/routes/api.ts';

const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.get('/api/health', async (req, res) => {
  if (req.query.db === '1') {
    try {
      await db.execute(sql`select 1`);
      res.json({ ok: true, service: 'uniqora-uov', db: 'connected' });
    } catch {
      res.status(503).json({ ok: false, service: 'uniqora-uov', db: 'error' });
    }
    return;
  }
  res.json({ ok: true, service: 'uniqora-uov' });
});

app.use('/api', apiRouter);

export default app;
