'use client';
import { useEffect, useMemo, useState } from 'react';
import Icon from './icon';

const types = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const maxBytes = 8 * 1024 * 1024;

type Props = {
  file: File | null;
  saved: { name: string } | null;
  removed: boolean;
  onPick: (file: File) => void;
  onClear: () => void;
  onRemoveSaved: (removed: boolean) => void;
};

const fileSize = (bytes: number) => bytes < 1024 * 1024
  ? `${Math.max(1, Math.round(bytes / 1024))} KB`
  : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function ReceiptField({ file, saved, removed, onPick, onClear, onRemoveSaved }: Props) {
  const [problem, setProblem] = useState('');
  const preview = useMemo(() => file?.type.startsWith('image/') ? URL.createObjectURL(file) : null, [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const picker = (label: string, className: string) => <label className={className}>
    <input
      type="file"
      aria-label={label}
      accept={types.join(',')}
      onChange={event => {
        const picked = event.target.files?.[0];
        // Clearing the input lets the same file be chosen again after removal.
        event.target.value = '';
        if (!picked) return;
        if (!types.includes(picked.type)) return setProblem('Use a JPG, PNG, WebP or PDF.');
        if (picked.size > maxBytes) return setProblem('Use a file under 8 MB.');
        setProblem('');
        onPick(picked);
      }}
    />
    {className === 'tb-receipt-add' && <Icon name="plus" size={20} />}{label}
  </label>;

  const current = file
    ? { name: file.name, detail: fileSize(file.size), image: preview }
    : saved && !removed ? { name: saved.name, detail: 'Saved receipt', image: null } : null;

  return <div className="tb-receipt" role="group" aria-label="Receipt">
    <span className="tb-receipt-title">Receipt</span>
    {current ? <div className="tb-receipt-card">
      {/* Local object URL, so there is nothing for next/image to optimise. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {current.image ? <img src={current.image} alt="" /> : <span className="tb-receipt-icon"><Icon name="receipt" /></span>}
      <span className="tb-receipt-text"><strong>{current.name}</strong><small>{current.detail}</small></span>
      {picker('Replace', 'tb-receipt-replace')}
      <button
        type="button"
        className="tb-receipt-remove"
        aria-label={`Remove ${current.name}`}
        title="Remove"
        onClick={() => { setProblem(''); if (file) onClear(); else onRemoveSaved(true); }}
      ><Icon name="close" size={20} /></button>
    </div> : picker('Add photo or PDF', 'tb-receipt-add')}
    {removed && !file && <small className="tb-receipt-note">
      Removed when you save. <button type="button" onClick={() => onRemoveSaved(false)}>Undo</button>
    </small>}
    {problem && <small className="tb-receipt-note negative" role="alert">{problem}</small>}
  </div>;
}
