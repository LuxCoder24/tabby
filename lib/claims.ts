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

// The name of the person an open claim link is for. Null for ordinary invites
// and for links that were used or have expired.
export async function claimLinkName(token: string) {
  const link = await database.prepare('SELECT claims, (SELECT name FROM ot_users WHERE email=claims) AS name FROM ot_invites WHERE token=? AND claims IS NOT NULL AND used_by IS NULL AND created_at >= ?').bind(readInviteCode(token), Date.now() - week).first<{claims:string;name:string|null}>();
  if (!link) return null;
  return link.name ?? (link.claims === legacyAccounts()?.josh ? 'Josh' : null);
}

export async function claimLinkNameIn(path: string) {
  const token = new URL(path, 'https://tabby.invalid').searchParams.get('invite');
  return token ? claimLinkName(token) : null;
}
