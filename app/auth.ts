import { redirect } from 'next/navigation';
import { legacyAccounts } from '../lib/legacy-accounts';
import { supabaseAuth } from '../lib/supabase-auth';

export type TabbyUser = {
  userId: string;
  email: string;
  fullName: string | null;
};

export async function getTabbyUser(): Promise<TabbyUser | null> {
  const client = await supabaseAuth();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user?.email || !user.email_confirmed_at) return null;
  const name = user.user_metadata.full_name ?? user.user_metadata.name;
  return { userId: user.id, email: user.email.trim().toLowerCase(), fullName: typeof name === 'string' ? name : null };
}

export function isLegacyUser(user: TabbyUser): boolean {
  const accounts = legacyAccounts();
  return !!accounts && (user.email === accounts.nathan || user.email === accounts.josh);
}

export async function requireTabbyUser(returnTo: string): Promise<TabbyUser> {
  const user = await getTabbyUser();
  if (user) return user;
  redirect('/welcome?next=' + encodeURIComponent(safeReturnPath(returnTo)));
}

export function safeReturnPath(path: string): string {
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\r\n]/.test(path)) return '/';
  const url = new URL(path, 'https://tabby.invalid');
  return url.origin === 'https://tabby.invalid' && url.pathname === '/' ? '/' + url.search : '/';
}
