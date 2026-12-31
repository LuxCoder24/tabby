import { safeReturnPath } from '../../auth';
import { siteOrigin } from '../../../lib/site-url';
import { forgetSignInEmail } from '../../../lib/sign-in-email';
import { supabaseAuth } from '../../../lib/supabase-auth';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = siteOrigin(request);
  const next = safeReturnPath(url.searchParams.get('next') ?? '/');
  const code = url.searchParams.get('code');
  if (code) {
    const client = await supabaseAuth();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      await forgetSignInEmail();
      return Response.redirect(new URL(next, origin), 303);
    }
  }
  // Supabase sends a code only after it confirms the email. Opening the link in
  // another browser confirms it too, but can't sign that browser in.
  const confirming = url.searchParams.get('confirm') === '1';
  const login = new URL('/login', origin);
  login.searchParams.set('next', next);
  login.searchParams.set('view', 'sign-in');
  login.searchParams.set('status', !confirming ? 'provider' : code ? 'confirmed' : 'expired');
  return Response.redirect(login, 303);
}
