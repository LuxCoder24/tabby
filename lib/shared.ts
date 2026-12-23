import { database } from './database';
import type { TabbyUser } from '../app/auth';
import { isLegacyUser } from '../app/auth';
import { legacyAccounts } from './legacy-accounts';

const db = () => database;
export const emailOf = (user: TabbyUser) => user.email.trim().toLowerCase();
export async function authorize(user: TabbyUser) {
  const email = emailOf(user);
  if (isLegacyUser(user)) {
    const name = email === legacyAccounts()?.nathan ? 'Nathan' : 'Josh';
    await db().prepare('INSERT INTO ot_users (email,name) VALUES (?,?) ON CONFLICT DO NOTHING').bind(email,name).run();
  }
  return !!await db().prepare('SELECT email FROM ot_users WHERE email = ?').bind(email).first();
}
export async function friends(email: string) {
  const rows = await db().prepare('SELECT u.email,u.name FROM ot_users u JOIN ot_friends f ON (f.a = ? AND f.b = u.email) OR (f.b = ? AND f.a = u.email) ORDER BY u.name').bind(email,email).all<{email:string;name:string}>();
  const all = rows.results ?? [];
  const group = await db().prepare(`SELECT DISTINCT u.email,u.name FROM ot_users u WHERE u.email<>? AND u.email IN (SELECT member.value FROM ot_transactions t, jsonb_array_elements_text(t.participants::jsonb) member(value) WHERE EXISTS (SELECT 1 FROM jsonb_array_elements_text(t.participants::jsonb) viewer(value) WHERE viewer.value=?))`).bind(email,email).all<{email:string;name:string}>();
  for(const p of group.results??[]) if(!all.some(f=>f.email===p.email))all.push(p);
  const accounts = legacyAccounts();
  if (accounts && (email === accounts.nathan || email === accounts.josh)) {
    const other = email === accounts.nathan
      ? {email:accounts.josh,name:'Josh'}
      : {email:accounts.nathan,name:'Nathan'};
    if (!all.some(p => p.email === other.email)) all.unshift(other);
  }
  return all;
}
export { db };
