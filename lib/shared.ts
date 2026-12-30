import { database } from './database';
import type { TabbyUser } from '../app/auth';
import { isLegacyUser } from '../app/auth';
import { legacyAccounts } from './legacy-accounts';
import { coatFor, type Coat } from './coats';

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
type PersonRow = {email:string;name:string;tabby_face:string|null;tabby_ears:string|null};
export type Friend = {email:string;name:string;coat:Coat};
const withCoat = (row: PersonRow): Friend => ({email:row.email,name:row.name,coat:coatFor(row.email,row.tabby_face,row.tabby_ears)});
export async function profileOf(email: string) {
  const row = await db().prepare('SELECT name,tabby_face,tabby_ears FROM ot_users WHERE email=?').bind(email).first<PersonRow>();
  return {name:row?.name,coat:coatFor(email,row?.tabby_face,row?.tabby_ears)};
}
export async function friends(email: string): Promise<Friend[]> {
  const rows = await db().prepare('SELECT u.email,u.name,u.tabby_face,u.tabby_ears FROM ot_users u JOIN ot_friends f ON (f.a = ? AND f.b = u.email) OR (f.b = ? AND f.a = u.email) ORDER BY u.name').bind(email,email).all<PersonRow>();
  const all = (rows.results ?? []).map(withCoat);
  const group = await db().prepare(`SELECT DISTINCT u.email,u.name,u.tabby_face,u.tabby_ears FROM ot_users u WHERE u.email<>? AND u.email IN (SELECT member.value FROM ot_transactions t, jsonb_array_elements_text(t.participants::jsonb) member(value) WHERE EXISTS (SELECT 1 FROM jsonb_array_elements_text(t.participants::jsonb) viewer(value) WHERE viewer.value=?))`).bind(email,email).all<PersonRow>();
  for(const p of group.results??[]) if(!all.some(f=>f.email===p.email))all.push(withCoat(p));
  const accounts = legacyAccounts();
  if (accounts && (email === accounts.nathan || email === accounts.josh)) {
    const other = email === accounts.nathan
      ? {email:accounts.josh,name:'Josh'}
      : {email:accounts.nathan,name:'Nathan'};
    if (!all.some(p => p.email === other.email)) all.unshift({...other,coat:(await profileOf(other.email)).coat});
  }
  return all;
}
export { db };
