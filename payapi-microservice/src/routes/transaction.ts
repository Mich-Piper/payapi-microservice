// src/routes/transaction.ts
import { Router } from 'express';
import { db } from '../db';

const router = Router();

// GET /transaction/:reference
router.get('/:reference', async (req, res) => {
  const row = await db('transactions')
    .where({ reference: req.params.reference })
    .first();

  if (!row) return res.status(404).json({ error: 'Transaction not found' });

  res.json({
    reference:  row.reference,
    provider:   row.provider,
    amount:     row.amount,
    currency:   row.currency,
    status:     row.status,
    createdAt:  row.created_at,
    settledAt:  row.settled_at,
  });
});

// GET /transaction?status=success&limit=20
router.get('/', async (req, res) => {
  const { status, limit = 20, offset = 0 } = req.query;
  const query = db('transactions').orderBy('created_at', 'desc').limit(Number(limit)).offset(Number(offset));
  if (status) query.where({ status });

  const rows = await query;
  res.json(rows);
});

export default router;
