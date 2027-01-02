import type { Metadata } from 'next';
import { safeReturnPath } from '../auth';
import { inviteStateIn } from '../../lib/claims';
import Icon from '../../components/icon';
import { TabbyPeek, brandCoat } from '../../components/tabby-cat';
import '../../components/tabby.css';

export const metadata: Metadata = { title: 'Welcome to Tabby' };

const points = [
  { icon: 'receipt', title: 'Add what you paid', text: 'Dinner, rides, tickets. Split it equally or your own way.' },
  { icon: 'friends', title: 'See who owes who', text: 'Your cat is happy when you’re owed and sad when you owe.' },
  { icon: 'swap', title: 'Settle up', text: 'Pay each other however you like, then record it here.' },
] as const;

export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeReturnPath((await searchParams).next ?? '/');
  const invite = await inviteStateIn(next);
  if (invite?.problem) return <main className="tb-auth">
    <div className="tb-authcard">
      <TabbyPeek className="tb-auth-cat" coat={brandCoat} mood="content" />
      <div className="tb-logo">tabby</div>
      <h1>{invite.problem}</h1>
      <p>Each link works for one friend, for seven days. If you already joined, sign in. If not, ask your friend for a new link.</p>
      <a className="tb-primary" href="/login?view=sign-in">Sign in</a>
      <p className="tb-fineprint links"><a href="/terms">Terms</a><a href="/privacy">Privacy</a></p>
    </div>
  </main>;
  const invited = !!invite;
  const person = invite?.person;
  const login = (view: string) => `/login?view=${view}&next=${encodeURIComponent(next)}`;
  return <main className="tb-auth">
    <div className="tb-authcard">
      <TabbyPeek className="tb-auth-cat" coat={brandCoat} mood="happy" />
      <div className="tb-logo">tabby</div>
      <h1>{person ? `This link is for ${person}` : invited ? 'A friend invited you!' : 'Split costs, stay friends.'}</h1>
      <p>{person ? `Hey ${person}! Sign in or create an account to join your friend. Any email works.` : invited ? 'Sign in or create an account to join them.' : 'Keep track of shared expenses together.'}</p>
      <ul className="tb-points">{points.map(point => <li key={point.title}>
        <span className="tb-txicon"><Icon name={point.icon} /></span>
        <span><strong>{point.title}</strong><small>{point.text}</small></span>
      </li>)}</ul>
      <p className="tb-friendly">Tabby is just between friends, like a message. It isn’t a legal record, and it doesn’t move money.</p>
      <a className="tb-primary" href={login('create')}>Create an account</a>
      <p className="tb-switch">Already have an account? <a href={login('sign-in')}>Sign in</a></p>
      {person && <a className="tb-secondary tb-not-me" href="/welcome">Not {person}?</a>}
      {!invited && <p className="tb-invite-only">New here? You’ll need a code or link from a friend.</p>}
      <p className="tb-fineprint links"><a href="/terms">Terms</a><a href="/privacy">Privacy</a></p>
    </div>
  </main>;
}
