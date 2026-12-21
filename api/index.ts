import 'dotenv/config';
import express from 'express';
import { sql } from 'drizzle-orm';
import { classifyDatabaseError, db, isDatabaseConfigured } from '../src/db/index.ts';
import { apiRouter } from '../src/routes/api.ts';

const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.get('/api/health', async (req, res) => {
  if (req.query.db === '1') {
    if (!isDatabaseConfigured()) {
      res.status(503).json({
        ok: false,
        service: 'uniqora-uov',
        db: 'not_configured',
        code: 'NOT_CONFIGURED',
      });
      return;
    }
    try {
      await db.execute(sql`select 1`);
      await db.execute(sql`select id, approval_status from users limit 1`);
      res.json({ ok: true, service: 'uniqora-uov', db: 'connected' });
    } catch (err) {
      console.error('Health DB check failed:', err);
      const info = classifyDatabaseError(err);
      res.status(503).json({
        ok: false,
        service: 'uniqora-uov',
        db: info?.db ?? 'error',
        code: info?.code ?? 'DB_ERROR',
      });
    }
    return;
  }
  res.json({ ok: true, service: 'uniqora-uov' });
});

app.use('/api', apiRouter);

export default app;
