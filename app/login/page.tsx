import { env } from 'cloudflare:workers';
import { safeReturnPath } from '../auth';
import { TabbyPeek, brandCoat } from '../../components/tabby-cat';
import '../../components/tabby.css';

export const dynamic = 'force-dynamic';

const messages: Record<string, string> = {
  invalid: 'Sign-in failed. Check your email and password and try again.',
  confirmation: 'Check your email to confirm your account, then sign in.',
  unconfirmed: 'Your email isn’t confirmed yet. Open the link in the email we sent you (check spam too), then sign in.',
  wait: 'We can’t send another confirmation email just yet. Check your inbox and spam, or try again later.',
  'sign-up': 'We couldn’t create that account. Check your email, try a longer password, or try again later.',
  callback: 'This link couldn’t sign you in here. If you were confirming your email, that may already be done, so try signing in.',
};

export default async function Login({ searchParams }: { searchParams: Promise<{next?:string; status?:string}> }) {
  const params = await searchParams;
  const next = safeReturnPath(params.next ?? '/');
  return <main className="tb-auth">
    <div className="tb-authcard">
      <TabbyPeek className="tb-auth-cat" coat={brandCoat} mood="content"/>
      <div className="tb-logo">tabby</div>
      <h1>Sign in to Tabby</h1>
      <p>Use the email you previously used for Tabby to see your existing expenses.</p>
      {params.status && messages[params.status] && <p role="status">{messages[params.status]}</p>}
      <form method="post" action="/auth/login">
        <input type="hidden" name="next" value={next}/>
        <label>Email<input name="email" type="email" required autoComplete="email"/></label>
        <label>Password<input name="password" type="password" required autoComplete="current-password"/></label>
        <button className="tb-primary" name="action" value="sign-in">Sign in</button>
        <button className="tb-secondary" name="action" value="sign-up">Create account</button>
      </form>
      {env.TABBY_SIGN_IN_PROVIDER === 'github' || env.TABBY_SIGN_IN_PROVIDER === 'google' ? <form method="post" action="/auth/login">
        <input type="hidden" name="next" value={next}/>
        <button className="tb-secondary" name="action" value="oauth">Continue with {env.TABBY_SIGN_IN_PROVIDER === 'github' ? 'GitHub' : 'Google'}</button>
      </form> : null}
      <p className="tb-fineprint">By continuing, you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy policy</a>.</p>
    </div>
  </main>;
}
