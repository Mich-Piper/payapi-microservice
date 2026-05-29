// src/routes/webhook.ts
import { Router, Request, Response } from 'express';
import { getProvider } from '../providers';
import { appendAuditLog } from '../services/auditLog';
import { db } from '../db';

const router = Router();

// POST /webhook/:provider  — raw body required for HMAC verification
router.post('/:provider', async (req: Request, res: Response) => {
  const { provider: providerName } = req.params;

  let provider;
  try {
    provider = getProvider(providerName);
  } catch {
    return res.status(404).json({ error: `Unknown provider: ${providerName}` });
  }

  // Get raw body (express.raw() must be used on this route)
  const rawBody  = (req as any).rawBody as string;
  const signature = (
    req.headers['x-paystack-signature'] ||
    req.headers['verif-hash'] ||
    req.headers['stripe-signature']
  ) as string;

  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  // Acknowledge immediately; process async
  res.status(200).send('OK');

  const event = JSON.parse(rawBody);
  await processWebhookEvent(providerName, event);
});

async function processWebhookEvent(provider: string, event: any) {
  try {
    const eventType: string = event.event || event.type || '';

    if (['charge.success', 'charge.completed', 'payment_intent.succeeded'].includes(eventType)) {
      const reference = event.data?.reference || event.data?.object?.metadata?.reference;
      if (!reference) return;

      await db('transactions')
        .where({ reference })
        .update({ status: 'success', settled_at: new Date() });

      await appendAuditLog({
        reference,
        event:  'webhook_charge_success',
        actor:  provider,
        data:   { eventType, provider },
      });
    }

    if (['charge.failed', 'payment_intent.payment_failed'].includes(eventType)) {
      const reference = event.data?.reference || event.data?.object?.metadata?.reference;
      if (!reference) return;

      await db('transactions')
        .where({ reference })
        .update({ status: 'failed', failure_reason: event.data?.gateway_response || 'Failed' });
    }

    if (['refund.processed', 'charge.dispute.create'].includes(eventType)) {
      await appendAuditLog({
        reference: event.data?.transaction_reference || 'N/A',
        event:  eventType,
        actor:  provider,
        data:   event.data,
      });
    }
  } catch (err) {
    console.error('[webhook] processing error:', err);
  }
}

export default router;
