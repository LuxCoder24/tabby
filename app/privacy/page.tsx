import type { Metadata } from 'next';
import LegalPage from '../../components/legal-page';

export const metadata: Metadata = { title: 'Privacy · Tabby' };

export default function Privacy() {
  return <LegalPage title="Privacy policy" summary="Tabby keeps what it needs to split expenses with your friends. It has no ads and no analytics trackers, and we don’t sell your information.">
    <h2>What Tabby keeps</h2>
    <ul>
      <li><b>Your account:</b> your email address, your name and your cat’s colors. If you choose a password, our sign-in service stores it in scrambled form. If you sign in with GitHub, we also get your basic GitHub profile, such as your username and picture.</li>
      <li><b>Your tabs:</b> expenses, payments, amounts, dates, notes, receipts, and who was involved.</li>
      <li><b>Your circle:</b> who you’re friends with and the invite codes and links you create.</li>
      <li><b>Technical records:</b> sign-in details such as your IP address and browser, and logs that help us fix problems.</li>
    </ul>
    <h2>Who can see it</h2>
    <ul>
      <li>Friends, and people you share an expense with, can see your name, email address and cat.</li>
      <li>Everyone included in an expense or payment can see all of it, including the note and receipt. Hide card numbers and other private details before you add a receipt.</li>
      <li>The person who runs Tabby can access stored information when needed to run or fix the app.</li>
    </ul>
    <h2>Services we use</h2>
    <p>Supabase handles sign-in and stores the data and receipts. Cloudflare runs the app and keeps its logs. GitHub is involved only if you sign in with it. They process information for Tabby and may do so in other countries.</p>
    <p>We don’t share your information with anyone else unless the law requires it.</p>
    <h2>Cookies and your device</h2>
    <p>Tabby uses cookies only to sign you in and keep you signed in. It also saves the time of your latest payment on your device, so your cat knows when to celebrate.</p>
    <h2>How long it stays</h2>
    <p>Information stays until it’s deleted. The person who added an expense can delete it, which removes it and its receipt for everyone. Copies may remain in backups for a while.</p>
    <h2>Your choices</h2>
    <p>To see, correct or delete your information, or to close your account, message the friend who invited you or the person who runs Tabby. Expenses you shared may stay visible to the friends who were part of them.</p>
    <p>Tabby isn’t for children under 13.</p>
    <h2>Changes</h2>
    <p>If this policy changes, we’ll update this page and the date at the top.</p>
  </LegalPage>;
}
