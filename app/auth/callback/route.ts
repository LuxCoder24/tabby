import { safeReturnPath } from '../../auth';
import { siteOrigin } from '../../../lib/site-url';
import { supabaseAuth } from '../../../lib/supabase-auth';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = siteOrigin(request);
  const next = safeReturnPath(url.searchParams.get('next') ?? '/');
  const code = url.searchParams.get('code');
  if (code) {
    const client = await supabaseAuth();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return Response.redirect(new URL(next, origin), 303);
  }
  const login = new URL('/login', origin);
  login.searchParams.set('next', next);
  login.searchParams.set('status', 'callback');
  return Response.redirect(login, 303);
}
