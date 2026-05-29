// src/services/auditLog.ts
import { db } from '../db';

interface AuditEntry {
  reference: string;
  event:     string;
  actor?:    string;
  data?:     Record<string, unknown>;
}

export async function appendAuditLog(entry: AuditEntry) {
  await db('audit_log').insert({
    reference:  entry.reference,
    event:      entry.event,
    actor:      entry.actor || null,
    data:       JSON.stringify(entry.data || {}),
    created_at: new Date(),
  });
}
