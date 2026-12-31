import { env } from 'cloudflare:workers';
import { safeReturnPath } from '../../auth';
import { siteOrigin } from '../../../lib/site-url';
import { supabaseAuth } from '../../../lib/supabase-auth';

export async function POST(request: Request) {
  const origin = siteOrigin(request);
  if (request.headers.get('origin') !== origin) return new Response('Forbidden', { status: 403 });
  const form = await request.formData();
  const next = safeReturnPath(String(form.get('next') ?? '/'));
  const callback = new URL('/auth/callback', origin);
  callback.searchParams.set('next', next);
  const returnToLogin = (status: string) => {
    const url = new URL('/login', origin);
    url.searchParams.set('next', next);
    url.searchParams.set('status', status);
    return Response.redirect(url, 303);
  };
  const client = await supabaseAuth();
  const action = form.get('action');
  const provider = env.TABBY_SIGN_IN_PROVIDER;
  if (action === 'oauth' && (provider === 'github' || provider === 'google')) {
    const { data, error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: callback.href } });
    return !error && data.url ? Response.redirect(data.url, 303) : returnToLogin('invalid');
  }
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!email || !password || email.length > 320 || password.length > 300) return returnToLogin('invalid');
  if (action === 'sign-up') {
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: callback.href } });
    if (error) return returnToLogin(error.code === 'over_email_send_rate_limit' ? 'wait' : 'sign-up');
    return data.session ? Response.redirect(new URL(next, origin), 303) : returnToLogin('confirmation');
  }
  if (action !== 'sign-in') return returnToLogin('invalid');
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return returnToLogin(error.code === 'email_not_confirmed' ? 'unconfirmed' : 'invalid');
  return Response.redirect(new URL(next, origin), 303);
}
