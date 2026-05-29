// src/providers/paystack.ts
import axios from 'axios';
import { PaymentProvider, ChargeParams, ChargeResult } from './types';

const client = axios.create({
  baseURL: 'https://api.paystack.co',
  headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
  timeout: 15_000,
});

export const paystackProvider: PaymentProvider = {
  name: 'paystack',

  async initiateCharge(params: ChargeParams): Promise<ChargeResult> {
    const { data } = await client.post('/transaction/initialize', {
      email:     params.email,
      amount:    params.amount,
      currency:  params.currency,
      reference: params.reference,
      metadata:  params.metadata,
    });
    if (!data.status) throw new Error(`Paystack error: ${data.message}`);
    return {
      providerReference: data.data.reference,
      authorizationUrl:  data.data.authorization_url,
      accessCode:        data.data.access_code,
    };
  },

  async verifyCharge(reference: string) {
    const { data } = await client.get(`/transaction/verify/${reference}`);
    if (!data.status) throw new Error(`Paystack verify error: ${data.message}`);
    return {
      status:    data.data.status === 'success' ? 'success' : 'failed',
      amount:    data.data.amount,
      currency:  data.data.currency,
      paidAt:    new Date(data.data.paid_at),
      channel:   data.data.channel,
    };
  },

  async refund(reference: string, amount?: number) {
    const payload: Record<string, unknown> = { transaction: reference };
    if (amount) payload.amount = amount;
    const { data } = await client.post('/refund', payload);
    if (!data.status) throw new Error(`Paystack refund error: ${data.message}`);
    return { refundReference: data.data.id };
  },

  async getBalance() {
    const { data } = await client.get('/balance');
    if (!data.status) throw new Error('Could not fetch Paystack balance');
    return data.data.map((b: any) => ({
      currency: b.currency,
      balance:  b.balance,
    }));
  },

  verifyWebhookSignature(payload: string, signature: string): boolean {
    const { createHmac } = require('crypto');
    const expected = createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET!)
      .update(payload)
      .digest('hex');
    return expected === signature;
  },
};
