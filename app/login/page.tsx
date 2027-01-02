import { env } from 'cloudflare:workers';
import type { Metadata } from 'next';
import { safeReturnPath } from '../auth';
import { inviteStateIn } from '../../lib/claims';
import { signInEmail } from '../../lib/sign-in-email';
import { TabbyPeek, brandCoat } from '../../components/tabby-cat';
import '../../components/tabby.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sign in to Tabby' };

const errors: Record<string, string> = {
  invalid: 'That email and password don’t match. Check them and try again.',
  provider: 'That sign-in didn’t finish. Please try again.',
  expired: 'That link has expired or was already used. Try signing in. If your email still needs confirming, you can get a new link.',
  resend: 'Sign in with your email and password first, then you can get a new link.',
  password: 'Please choose a longer or stronger password.',
  'sign-up': 'We couldn’t create that account. Check your email and password, or try again later.',
  unconfirmed: 'Almost there! Confirm your email before you sign in.',
  wait: 'We can’t send another email just yet. Check your inbox and spam, or try again later.',
  'not-sent': 'We couldn’t send a new email. Please try again later.',
};

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; view?: string; status?: string }> }) {
  const params = await searchParams;
  const requested = safeReturnPath(params.next ?? '/');
  const [email, invite] = await Promise.all([signInEmail(), inviteStateIn(requested)]);
  // A link that no longer works shouldn't get in the way of signing in.
  const next = invite?.problem ? '/' : requested;
  const person = invite?.person;
  const view = params.view === 'create' || params.view === 'check-email' ? params.view : 'sign-in';
  const status = params.status ?? '';
  const error = Object.hasOwn(errors, status) ? errors[status] : null;
  const confirmed = view === 'sign-in' && status === 'confirmed';
  const link = (to: string) => `/login?view=${to}&next=${encodeURIComponent(next)}`;
  const provider = env.TABBY_SIGN_IN_PROVIDER === 'github' ? 'GitHub' : env.TABBY_SIGN_IN_PROVIDER === 'google' ? 'Google' : null;
  const creating = view === 'create';

  return <main className="tb-auth">
    <div className="tb-authcard">
      <TabbyPeek className="tb-auth-cat" coat={brandCoat} mood={confirmed || view === 'check-email' ? 'happy' : 'content'}/>
      <div className="tb-logo">tabby</div>
      {view === 'check-email' ? <>
        <h1>Check your email</h1>
        <p>One more step before you can use Tabby.</p>
        {error && <p className="tb-error" role="alert">{error}</p>}
        {status === 'resent' && <p className="tb-friendly" role="status">Done! We sent a new link.</p>}
        <ol className="tb-steps">
          <li><span>Open the email we sent to {email ? <strong>{email}</strong> : 'you'}. It comes from Supabase, our sign-in service. Check spam too.</span></li>
          <li><span>Tap the link to confirm your email.</span></li>
          <li><span>Come back here and sign in, if you aren’t already.</span></li>
        </ol>
        <a className="tb-primary" href={link('sign-in')}>I’ve confirmed, sign in</a>
        {email && <form method="post" action="/auth/login">
          <input type="hidden" name="next" value={next}/>
          <button className="tb-secondary" name="action" value="resend">Send a new link</button>
        </form>}
        <p className="tb-fineprint">No email? You may already have an account, so <a href={link('sign-in')}>try signing in</a>. Wrong address? <a href={link('create')}>Start again</a>.</p>
      </> : <>
        <h1>{creating ? 'Create your account' : confirmed ? 'Email confirmed!' : 'Sign in to Tabby'}</h1>
        <p>{creating ? 'We’ll email you a link to confirm your address. Then you’re in.' : confirmed ? 'You’re all set. Sign in to get started.' : 'Used Tabby before? Use the same email to see your expenses.'}</p>
        {person && <p className="tb-friendly">This link is for {person}. <a href={`/login?view=${view}`}>Not {person}?</a></p>}
        {error && <p className="tb-error" role="alert">{error}</p>}
        <form method="post" action="/auth/login">
          <input type="hidden" name="next" value={next}/>
          <label>Email<input name="email" type="email" required autoComplete="email" defaultValue={email}/></label>
          <label>{creating ? 'Choose a password' : 'Password'}<input name="password" type="password" required minLength={creating ? 6 : undefined} autoComplete={creating ? 'new-password' : 'current-password'}/></label>
          <button className="tb-primary" name="action" value={creating ? 'sign-up' : 'sign-in'}>{creating ? 'Create account' : 'Sign in'}</button>
        </form>
        {provider && <form method="post" action="/auth/login">
          <input type="hidden" name="next" value={next}/>
          <button className="tb-secondary" name="action" value="oauth">Continue with {provider}</button>
        </form>}
        {!confirmed && <p className="tb-switch">{creating ? 'Already have an account?' : 'New to Tabby?'} <a href={link(creating ? 'sign-in' : 'create')}>{creating ? 'Sign in' : 'Create an account'}</a></p>}
        <p className="tb-fineprint">By continuing, you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy policy</a>.</p>
      </>}
    </div>
  </main>;
}
