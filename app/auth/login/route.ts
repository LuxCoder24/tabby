import { env } from 'cloudflare:workers';
import { safeReturnPath } from '../../auth';
import { siteOrigin } from '../../../lib/site-url';
import { forgetSignInEmail, rememberSignInEmail, signInEmail } from '../../../lib/sign-in-email';
import { supabaseAuth } from '../../../lib/supabase-auth';

export async function POST(request: Request) {
  const origin = siteOrigin(request);
  if (request.headers.get('origin') !== origin) return new Response('Forbidden', { status: 403 });
  const form = await request.formData();
  const next = safeReturnPath(String(form.get('next') ?? '/'));
  const callback = new URL('/auth/callback', origin);
  callback.searchParams.set('next', next);
  const returnToLogin = (view: string, status?: string) => {
    const url = new URL('/login', origin);
    url.searchParams.set('next', next);
    url.searchParams.set('view', view);
    if (status) url.searchParams.set('status', status);
    return Response.redirect(url, 303);
  };
  const client = await supabaseAuth();
  const action = form.get('action');
  const provider = env.TABBY_SIGN_IN_PROVIDER;
  if (action === 'oauth' && (provider === 'github' || provider === 'google')) {
    const { data, error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: callback.href } });
    return !error && data.url ? Response.redirect(data.url, 303) : returnToLogin('sign-in', 'provider');
  }
  const confirm = new URL(callback);
  confirm.searchParams.set('confirm', '1');
  if (action === 'resend') {
    const email = await signInEmail();
    if (!email) return returnToLogin('sign-in', 'resend');
    const { error } = await client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: confirm.href } });
    if (!error) return returnToLogin('check-email', 'resent');
    return returnToLogin('check-email', error.code === 'over_email_send_rate_limit' ? 'wait' : 'not-sent');
  }
  const signUp = action === 'sign-up';
  const view = signUp ? 'create' : 'sign-in';
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!signUp && action !== 'sign-in') return returnToLogin('sign-in', 'invalid');
  if (!email || !password || email.length > 320 || password.length > 300) return returnToLogin(view, signUp ? 'sign-up' : 'invalid');
  await rememberSignInEmail(email);
  if (signUp) {
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: confirm.href } });
    if (error?.code === 'over_email_send_rate_limit') return returnToLogin('check-email', 'wait');
    if (error) return returnToLogin('create', error.code === 'weak_password' ? 'password' : 'sign-up');
    if (!data.session) return returnToLogin('check-email');
  } else {
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error?.code === 'email_not_confirmed') return returnToLogin('check-email', 'unconfirmed');
    if (error) return returnToLogin('sign-in', 'invalid');
  }
  await forgetSignInEmail();
  return Response.redirect(new URL(next, origin), 303);
}
