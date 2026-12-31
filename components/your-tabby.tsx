'use client';
import { useState } from 'react';
import { coatColors, coatNames, type Coat } from '../lib/coats';
import { CatAvatar, TabbyPortrait } from './tabby-cat';

type Props = { name: string; coat: Coat; onSaved: (coat: Coat) => void };

export default function YourTabby({ name, coat, onSaved }: Props) {
  const [draft, setDraft] = useState(coat);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    setSaving(true);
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
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not save your tabby.');
      setSaving(false);
    }
  }

  const picker = (part: keyof Coat, title: string) => <fieldset className="tb-swatches" disabled={saving}>
    <legend>{title}</legend>
    {coatNames.map(color => <label key={color}>
      <input type="radio" name={'tabby-' + part} value={color} checked={draft[part] === color}
        onChange={() => setDraft({ ...draft, [part]: color })} />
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
    <button className="tb-primary tb-save" disabled={saving}>{saving ? 'Saving…' : 'Save my tabby'}</button>
  </form>;
}
