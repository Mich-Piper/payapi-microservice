// src/routes/refund.ts
import { Router } from 'express';
import { z } from 'zod';
import { getProvider } from '../providers';
import { appendAuditLog } from '../services/auditLog';
import { db } from '../db';

const router = Router();

const RefundSchema = z.object({
  reference: z.string(),
  amount:    z.number().positive().optional(),
});

// POST /refund
router.post('/', async (req, res) => {
  const parsed = RefundSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.flatten() });

  const { reference, amount } = parsed.data;

  const tx = await db('transactions').where({ reference }).first();
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });
  if (tx.status !== 'success') {
    return res.status(400).json({ error: `Cannot refund a transaction with status: ${tx.status}` });
  }

  const provider = getProvider(tx.provider);
  const result   = await provider.refund(reference, amount);

  await db('transactions').where({ reference }).update({ status: 'refunded' });
  await appendAuditLog({ reference, event: 'refund_initiated', actor: 'api', data: result });

  res.json({ status: 'refunded', refundReference: result.refundReference });
});

export default router;
