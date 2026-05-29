// src/providers/types.ts

export interface ChargeParams {
  amount:    number;       // in smallest currency unit (kobo, cents)
  currency:  string;
  email:     string;
  reference: string;
  metadata?: Record<string, unknown>;
}

export interface ChargeResult {
  providerReference: string;
  authorizationUrl:  string;
  accessCode?:       string;
}

export interface VerifyResult {
  status:   'success' | 'failed' | 'pending';
  amount:   number;
  currency: string;
  paidAt?:  Date;
  channel?: string;
}

export interface BalanceEntry {
  currency: string;
  balance:  number;
}

export interface PaymentProvider {
  name: string;
  initiateCharge(params: ChargeParams): Promise<ChargeResult>;
  verifyCharge(reference: string): Promise<VerifyResult>;
  refund(reference: string, amount?: number): Promise<{ refundReference: string }>;
  getBalance(): Promise<BalanceEntry[]>;
  verifyWebhookSignature(payload: string, signature: string): boolean;
}
