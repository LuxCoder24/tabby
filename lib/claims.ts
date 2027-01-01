import { database } from './database';

// Someone who joined with a claim link keeps the history stored under `claims`,
// whichever email they sign in with.
export async function claimedEmail(signInEmail: string) {
  const claim = await database.prepare('SELECT claims FROM ot_invites WHERE used_by=? AND claims IS NOT NULL LIMIT 1').bind(signInEmail).first<{claims:string}>();
  return claim?.claims ?? signInEmail;
}
