import { NextResponse } from 'next/server';
import { getTabbyUser, isLegacyUser } from '../../../auth';
import {
  deleteEntry,
  fileBucket,
  getEntryType,
  getReceiptMeta,
  updateEntry,
  type Person,
} from '../../../../lib/ledger';

export const dynamic = 'force-dynamic';

const categories = new Set(['food', 'travel', 'fun', 'home', 'other']);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getTabbyUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!isLegacyUser(user)) return forbidden();

  const { id } = await context.params;
  const existingType = await getEntryType(id);
  if (!existingType) return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });

  try {
    const form = await request.formData();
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

    if (existingType === 'expense') {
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

    const updated = await updateEntry({
      id, type: existingType, description, amountCents, paidBy,
      nathanPaidCents, joshPaidCents, nathanShareCents, joshShareCents,
      balanceDeltaCents, category, note: clean(text(form, 'note'), 300) || null,
      expenseDate,
    });
    if (!updated) return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Could not update ledger entry', error);
    return NextResponse.json({ error: 'That transaction could not be updated. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getTabbyUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!isLegacyUser(user)) return forbidden();

  const { id } = await context.params;
  const receipt = await getReceiptMeta(id);
  const deleted = await deleteEntry(id);
  if (!deleted) return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });

  if (receipt) {
    try {
      await fileBucket().delete(receipt.key);
    } catch (error) {
      console.error('Could not remove deleted transaction receipt', error);
    }
  }
  return NextResponse.json({ ok: true });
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
