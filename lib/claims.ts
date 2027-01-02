import { database } from './database';
import { readInviteCode } from './invite-code';
import { legacyAccounts } from './legacy-accounts';

const week = 7 * 86400000;

// Someone who joined with a claim link keeps the history stored under `claims`,
// whichever email they sign in with.
export async function claimedEmail(signInEmail: string) {
  const claim = await database.prepare('SELECT claims FROM ot_invites WHERE used_by=? AND claims IS NOT NULL LIMIT 1').bind(signInEmail).first<{claims:string}>();
  return claim?.claims ?? signInEmail;
}

export type InviteState = {
  // Why the invite no longer works, or null while it still does.
  problem: string | null;
  // Who an open claim link is for. Null for ordinary invites.
  person: string | null;
  usedBy: string | null;
};

// What an invite link's pages should say. Only the join route uses an invite up,
// and it checks all of this again in the same statement that claims it.
export async function inviteState(token: string): Promise<InviteState> {
  const row = await database.prepare('SELECT claims, used_by, created_at, (SELECT name FROM ot_users WHERE email=claims) AS name FROM ot_invites WHERE token=?').bind(readInviteCode(token)).first<{claims:string|null;used_by:string|null;created_at:number|string;name:string|null}>();
  const closed = (problem: string) => ({ problem, person: null, usedBy: row?.used_by ? row.claims ?? row.used_by : null });
  if (!row) return closed('This link doesn’t work');
  if (row.used_by) return closed('This link has already been used');
  if (Number(row.created_at) < Date.now() - week) return closed('This link has expired');
  const person = row.claims && (row.name ?? (row.claims === legacyAccounts()?.josh ? 'Josh' : null));
  return { problem: null, person, usedBy: null };
}

export async function inviteStateIn(path: string) {
  const token = new URL(path, 'https://tabby.invalid').searchParams.get('invite');
  return token ? inviteState(token) : null;
}
