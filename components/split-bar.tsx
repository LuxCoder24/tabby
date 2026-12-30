import { coatColors, type Coat } from '../lib/coats';
import { CatAvatar } from './tabby-cat';

export type SplitPart = { id: string; label: string; initial: string; coat: Coat; cents: number };

/** One straight bar divided by each person's share, in their cat's face color. */
export default function SplitBar({ parts, total, format }: { parts: SplitPart[]; total: number; format: (cents: number) => string }) {
  const left = Math.max(0, total - parts.reduce((sum, part) => sum + part.cents, 0));
  return <div className="tb-split">
    <div className="tb-split-bar" aria-hidden="true">
      {parts.filter(part => part.cents > 0).map(part => <span key={part.id} style={{ flexGrow: part.cents, background: coatColors[part.coat.face].hex }} />)}
      {left > 0 && <span className="left" style={{ flexGrow: left }} />}
    </div>
    <ul>{parts.map(part => <li key={part.id}>
      <CatAvatar name={part.initial} coat={part.coat} size="small" />
      <span><small>{part.label}</small><strong>{format(part.cents)}</strong></span>
    </li>)}</ul>
  </div>;
}
