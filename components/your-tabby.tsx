'use client';
import { useState } from 'react';
import { coatColors, coatNames, type Coat } from '../lib/coats';
import { CatAvatar, TabbyPortrait } from './tabby-cat';

type Props = { name: string; coat: Coat; onSaved: (coat: Coat) => void };

export default function YourTabby({ name, coat, onSaved }: Props) {
  const [draft, setDraft] = useState(coat);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState('');

  async function save() {
    setStatus('saving');
    setError('');
    try {
      const response = await fetch('/api/coat', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await response.json() as { coat?: Coat; error?: string };
      if (!response.ok || !data.coat) throw new Error(data.error || 'Could not save your tabby.');
      onSaved(data.coat);
      setStatus('saved');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not save your tabby.');
      setStatus('idle');
    }
  }

  const picker = (part: keyof Coat, title: string) => <fieldset className="tb-swatches" disabled={status === 'saving'}>
    <legend>{title}</legend>
    {coatNames.map(color => <label key={color}>
      <input type="radio" name={'tabby-' + part} value={color} checked={draft[part] === color}
        onChange={() => { setDraft({ ...draft, [part]: color }); setStatus('idle'); }} />
      <span className="tb-swatch" style={{ background: coatColors[color].hex }} />
      {coatColors[color].label}
    </label>)}
  </fieldset>;

  return <form onSubmit={event => { event.preventDefault(); void save(); }}>
    <div className="tb-portrait-frame"><TabbyPortrait coat={draft} /></div>
    {picker('face', 'Face')}
    {picker('ears', 'Ears and stripes')}
    <div className="tb-seen-as"><CatAvatar name={name} coat={draft} /><span><strong>{name}</strong><small>How friends see you</small></span></div>
    {error && <p className="tb-error" role="alert">{error}</p>}
    <button className="tb-primary tb-save" disabled={status === 'saving'}>{status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : 'Save my tabby'}</button>
  </form>;
}
