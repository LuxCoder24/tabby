import { requireTabbyUser, isLegacyUser } from './auth';
import { authorize, profileOf, emailOf, friends } from '../lib/shared';
import { listEntries } from '../lib/ledger';
import SharedApp from '../components/shared-app';
import { legacyAccounts } from '../lib/legacy-accounts';
import { claimLinkName } from '../lib/claims';
import { coatFor } from '../lib/coats';
import { invitePath } from '../lib/site-url';

export const dynamic = 'force-dynamic';
export default async function Home({searchParams}:{searchParams:Promise<{invite?:string}>}) {
  const params = await searchParams;
  const returnPath = params.invite ? invitePath(params.invite) : '/';
  const user = await requireTabbyUser(returnPath);
  const allowed = await authorize(user);
  const legacy = isLegacyUser(user);
  const email = emailOf(user);
  const [initialFriends, profile, inviteFor] = await Promise.all([allowed ? friends(email) : [], allowed ? profileOf(email) : {name:undefined,coat:coatFor(email)}, params.invite ? claimLinkName(params.invite) : null]);
  return <SharedApp me={email} initialCoat={profile.coat} name={profile.name || user.fullName || user.email.split('@')[0]} allowed={allowed} invite={params.invite || ''} inviteFor={inviteFor} initialFriends={initialFriends} legacyAccounts={legacy ? legacyAccounts() : null} legacyEntries={legacy ? await listEntries() : null} />;
}
