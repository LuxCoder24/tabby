import { NextResponse } from 'next/server';
import { getTabbyUser, isLegacyUser } from '../../auth';
import { fileBucket, insertEntry, listEntries, type Person } from '../../../lib/ledger';

export const dynamic = 'force-dynamic';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const categories = new Set(['food', 'travel', 'fun', 'home', 'other']);

export async function GET() {
  const user = await getTabbyUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!isLegacyUser(user)) return forbidden();
  return NextResponse.json({ entries: await listEntries() });
}

export async function POST(request: Request) {
  const user = await getTabbyUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!isLegacyUser(user)) return forbidden();

  try {
    const form = await request.formData();
    const type = text(form, 'type') === 'settlement' ? 'settlement' : 'expense';
    const amountCents = dollarsToCents(text(form, 'amount'));
    const expenseDate = validDate(text(form, 'date'));
    if (!amountCents || !expenseDate) return bad('Check the amount and date.');

    let description = clean(text(form, 'description'), 100);
    let paidBy: Person;
    let nathanPaidCents = 0;
    let joshPaidCents = 0;
    let nathanShareCents = 0;
    let joshShareCents = 0;
    let balanceDeltaCents = 0;
    let category = clean(text(form, 'category'), 20);

    if (type === 'expense') {
      if (!description) return bad('Add a short description.');
      nathanPaidCents = nonNegativeDollarsToCents(text(form, 'nathanPaid'));
      joshPaidCents = nonNegativeDollarsToCents(text(form, 'joshPaid'));
      if (nathanPaidCents < 0 || joshPaidCents < 0 || nathanPaidCents + joshPaidCents !== amountCents) {
        return bad('Nathan and Josh’s payments must add up to the total.');
      }
      paidBy = nathanPaidCents >= joshPaidCents ? 'nathan' : 'josh';
      nathanShareCents = nonNegativeDollarsToCents(text(form, 'nathanShare'));
      joshShareCents = nonNegativeDollarsToCents(text(form, 'joshShare'));
      if (nathanShareCents < 0 || joshShareCents < 0 || nathanShareCents + joshShareCents !== amountCents) {
        return bad('Nathan and Josh’s shares must add up to the total.');
      }
      balanceDeltaCents = nathanShareCents - nathanPaidCents;
      if (!categories.has(category)) category = 'other';
    } else {
      const settlementPayer = person(text(form, 'paidBy'));
      if (!settlementPayer) return bad('Choose who made the payment.');
      paidBy = settlementPayer;
      description = paidBy === 'nathan' ? 'Nathan paid Josh' : 'Josh paid Nathan';
      balanceDeltaCents = paidBy === 'nathan' ? -amountCents : amountCents;
      category = 'settlement';
    }

    const id = crypto.randomUUID();
    const receipt = form.get('receipt');
    let receiptKey: string | null = null;
    let receiptName: string | null = null;
    let receiptType: string | null = null;

    if (receipt instanceof File && receipt.size > 0) {
      if (receipt.size > 8 * 1024 * 1024) return bad('Receipts must be smaller than 8 MB.');
      if (!allowedTypes.has(receipt.type)) return bad('Use a JPG, PNG, WebP, or PDF receipt.');
      receiptKey = `receipts/${id}/${safeFilename(receipt.name)}`;
      receiptName = clean(receipt.name, 120) || 'receipt';
      receiptType = receipt.type;
      await fileBucket().put(receiptKey, receipt.stream(), {
        httpMetadata: { contentType: receipt.type },
      });
    }

    await insertEntry({
      id, type, description, amountCents, paidBy, nathanPaidCents, joshPaidCents,
      nathanShareCents, joshShareCents,
      balanceDeltaCents, category, note: clean(text(form, 'note'), 300) || null,
      expenseDate, receiptKey, receiptName, receiptType,
      createdByUserId: user.userId, createdByEmail: user.email, createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('Could not add ledger entry', error);
    return NextResponse.json({ error: 'That entry could not be saved. Please try again.' }, { status: 500 });
  }
}

const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
const clean = (value: string, max: number) => value.replace(/\s+/g, ' ').slice(0, max);
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
const forbidden = () => NextResponse.json({ error: 'This account does not have access.' }, { status: 403 });
const dollarsToCents = (value: string) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : null;
};
const nonNegativeDollarsToCents = (value: string) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : -1;
};
const person = (value: string): Person | null => value === 'nathan' || value === 'josh' ? value : null;
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
const safeFilename = (value: string) => value.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100) || 'receipt';
