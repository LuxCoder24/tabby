import { database } from './database';
export { fileBucket } from './receipts';

export type Person = 'nathan' | 'josh';
export type EntryType = 'expense' | 'settlement';

export type LedgerEntry = {
  id: string;
  type: EntryType;
  description: string;
  amountCents: number;
  paidBy: Person;
  nathanPaidCents: number;
  joshPaidCents: number;
  nathanShareCents: number;
  joshShareCents: number;
  balanceDeltaCents: number;
  category: string;
  note: string | null;
  expenseDate: string;
  receiptUrl: string | null;
  receiptName: string | null;
  createdByEmail: string;
  createdAt: string;
};

type EntryRow = {
  id: string; type: EntryType; description: string; amount_cents: number;
  paid_by: Person; nathan_paid_cents: number; josh_paid_cents: number;
  nathan_share_cents: number; josh_share_cents: number;
  balance_delta_cents: number; category: string; note: string | null;
  expense_date: string; receipt_key: string | null; receipt_name: string | null;
  created_by_email: string; created_at: string;
};

export async function listEntries(): Promise<LedgerEntry[]> {
  const result = await database.prepare(`
    SELECT id, type, description, amount_cents, paid_by,
      nathan_paid_cents, josh_paid_cents,
      nathan_share_cents, josh_share_cents, balance_delta_cents,
      category, note, expense_date, receipt_key, receipt_name,
      created_by_email, created_at
    FROM ledger_entries
    ORDER BY expense_date DESC, created_at DESC
  `).all<EntryRow>();

  return (result.results ?? []).map((row) => {
    const hasPaymentBreakdown = row.nathan_paid_cents + row.josh_paid_cents === row.amount_cents;
    const nathanPaidCents = hasPaymentBreakdown
      ? row.nathan_paid_cents
      : row.paid_by === 'nathan' ? row.amount_cents : 0;
    const joshPaidCents = hasPaymentBreakdown
      ? row.josh_paid_cents
      : row.paid_by === 'josh' ? row.amount_cents : 0;
    return ({
    id: row.id,
    type: row.type,
    description: row.description,
    amountCents: row.amount_cents,
    paidBy: row.paid_by,
    nathanPaidCents,
    joshPaidCents,
    nathanShareCents: row.nathan_share_cents,
    joshShareCents: row.josh_share_cents,
    balanceDeltaCents: row.balance_delta_cents,
    category: row.category,
    note: row.note,
    expenseDate: row.expense_date,
    receiptUrl: row.receipt_key ? `/api/receipts/${row.id}` : null,
    receiptName: row.receipt_name,
    createdByEmail: row.created_by_email,
    createdAt: row.created_at,
  });
  });
}

export async function insertEntry(entry: {
  id: string; type: EntryType; description: string; amountCents: number;
  paidBy: Person; nathanPaidCents: number; joshPaidCents: number;
  nathanShareCents: number; joshShareCents: number;
  balanceDeltaCents: number; category: string; note: string | null;
  expenseDate: string; receiptKey: string | null; receiptName: string | null;
  receiptType: string | null; createdByUserId: string; createdByEmail: string;
  createdAt: string;
}): Promise<void> {
  await database.prepare(`
    INSERT INTO ledger_entries (
      id, type, description, amount_cents, paid_by,
      nathan_paid_cents, josh_paid_cents,
      nathan_share_cents, josh_share_cents, balance_delta_cents,
      category, note, expense_date, receipt_key, receipt_name, receipt_type,
      created_by_user_id, created_by_email, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    entry.id, entry.type, entry.description, entry.amountCents, entry.paidBy,
    entry.nathanPaidCents, entry.joshPaidCents,
    entry.nathanShareCents, entry.joshShareCents, entry.balanceDeltaCents,
    entry.category, entry.note, entry.expenseDate, entry.receiptKey,
    entry.receiptName, entry.receiptType, entry.createdByUserId,
    entry.createdByEmail, entry.createdAt,
  ).run();
}

export async function getEntryType(id: string): Promise<EntryType | null> {
  const row = await database.prepare(`
    SELECT type FROM ledger_entries WHERE id = ?
  `).bind(id).first<{ type: EntryType }>();
  return row?.type ?? null;
}

export async function updateEntry(entry: {
  id: string; type: EntryType; description: string; amountCents: number;
  paidBy: Person; nathanPaidCents: number; joshPaidCents: number;
  nathanShareCents: number; joshShareCents: number;
  balanceDeltaCents: number; category: string; note: string | null;
  expenseDate: string;
}): Promise<boolean> {
  const result = await database.prepare(`
    UPDATE ledger_entries SET
      description = ?, amount_cents = ?, paid_by = ?,
      nathan_paid_cents = ?, josh_paid_cents = ?,
      nathan_share_cents = ?, josh_share_cents = ?, balance_delta_cents = ?,
      category = ?, note = ?, expense_date = ?
    WHERE id = ? AND type = ?
  `).bind(
    entry.description, entry.amountCents, entry.paidBy,
    entry.nathanPaidCents, entry.joshPaidCents,
    entry.nathanShareCents, entry.joshShareCents, entry.balanceDeltaCents,
    entry.category, entry.note, entry.expenseDate, entry.id, entry.type,
  ).run();
  return (result.meta.changes ?? 0) > 0;
}

export async function deleteEntry(id: string): Promise<boolean> {
  const result = await database.prepare(`
    DELETE FROM ledger_entries WHERE id = ?
  `).bind(id).run();
  return (result.meta.changes ?? 0) > 0;
}

export async function getReceiptMeta(id: string): Promise<{ key: string; name: string; type: string } | null> {
  const row = await database.prepare(`
    SELECT receipt_key, receipt_name, receipt_type
    FROM ledger_entries WHERE id = ? AND receipt_key IS NOT NULL
  `).bind(id).first<{ receipt_key: string; receipt_name: string; receipt_type: string }>();
  return row ? { key: row.receipt_key, name: row.receipt_name, type: row.receipt_type } : null;
}

