import type { Metadata } from 'next';
import LegalPage from '../../components/legal-page';

export const metadata: Metadata = { title: 'Terms · Tabby' };

export default function Terms() {
  return <LegalPage title="Terms and conditions" summary="Tabby is a friendly way to keep track of who paid for what. Treat an entry like a message between friends, not like a contract.">
    <h2>Not a legal ledger</h2>
    <p>Tabby is for informal use among friends. An entry is a note that one person wrote. It isn’t a contract, invoice, loan agreement or official receipt, and it isn’t meant to create, change or prove a legal debt.</p>
    <p>Please don’t use Tabby for business accounts, taxes, rent agreements, formal loans or legal disputes. If you need a record you can rely on, keep a proper one somewhere else.</p>
    <h2>Tabby doesn’t move money</h2>
    <p>“Settle up” only records a payment you already made another way. Tabby can’t send, hold, collect or refund money, and it doesn’t check that a payment happened.</p>
    <h2>Entries can be wrong</h2>
    <p>Friends type the entries, and the person who added one can edit or delete it at any time. Check the amounts with each other before you pay. If you disagree, talk it out.</p>
    <h2>Be a good friend</h2>
    <ul>
      <li>Use your own account, and invite only people you know.</li>
      <li>Add honest entries, and only share photos and details you’re allowed to share.</li>
      <li>Don’t use Tabby to harass or pressure anyone, or for anything illegal.</li>
      <li>Don’t try to break Tabby or get into other people’s tabs.</li>
      <li>You must be at least 13 to use Tabby.</li>
    </ul>
    <p>We may remove entries or accounts that break these rules.</p>
    <h2>No guarantees</h2>
    <p>Tabby is a small, free app offered as is. It may have mistakes, go offline or lose data, and it may change or shut down. As far as the law allows, we aren’t responsible for losses that come from using it, including money owed between friends.</p>
    <h2>Changes</h2>
    <p>If these terms change, we’ll update this page and the date at the top. If you keep using Tabby after that, the new terms apply.</p>
  </LegalPage>;
}
