import { requireTabbyUser, isLegacyUser } from './auth';
import { authorize, emailOf, friends } from '../lib/shared';
import { listEntries } from '../lib/ledger';
import SharedApp from '../components/shared-app';
import { legacyAccounts } from '../lib/legacy-accounts';
import { invitePath } from '../lib/site-url';

export const dynamic = 'force-dynamic';
export default async function Home({searchParams}:{searchParams:Promise<{invite?:string}>}) {
  const params = await searchParams;
  const returnPath = params.invite ? invitePath(params.invite) : '/';
  const user = await requireTabbyUser(returnPath);
  const allowed = await authorize(user);
  const legacy = isLegacyUser(user);
  return <SharedApp me={emailOf(user)} name={user.fullName || user.email.split('@')[0]} allowed={allowed} invite={params.invite || ''} initialFriends={allowed ? await friends(emailOf(user)) : []} legacyAccounts={legacy ? legacyAccounts() : null} legacyEntries={legacy ? await listEntries() : null} />;
}
