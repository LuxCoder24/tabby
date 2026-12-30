import { useId } from 'react';
import { coatColors, type Coat } from '../lib/coats';
import type { Mood } from '../lib/mood';

const ink = '#2A1509', blush = '#FFE9D2', nose = '#E8604F', outline = '#E8CDB4';
const head = 'M-47,-43 Q-45,-53 -36,-48 L-15,-34 Q0,-38 15,-34 L36,-48 Q45,-53 47,-43 L50,-6 C58,22 34,40 0,40 C-34,40 -58,22 -50,-6 Z';
const ears = 'M-47,-43 Q-45,-53 -36,-48 L-15,-34 L-49,-14 Z M47,-43 Q45,-53 36,-48 L15,-34 L49,-14 Z';
const isDark = (coat: Coat) => coat.face === 'midnight' || coat.face === 'cocoa';
const moodText: Record<Mood, string> = {
  happy: 'happy', sad: 'sad', content: 'content', smitten: 'smitten', asleep: 'asleep',
};

function Eyes({ mood, dark }: { mood: Mood; dark: boolean }) {
  const color = dark ? '#FFFFFF' : ink;
  const line = { fill: 'none', stroke: color, strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (mood === 'happy') return <path d="M-32,2 Q-23,-9 -14,2 M14,2 Q23,-9 32,2" {...line} />;
  if (mood === 'asleep') return <path d="M-32,-1 Q-23,8 -14,-1 M14,-1 Q23,8 32,-1" {...line} />;
  if (mood === 'smitten') return <path d="M-23,8 C-36,-2 -31,-12 -23,-6 C-15,-12 -10,-2 -23,8 Z M23,8 C10,-2 15,-12 23,-6 C31,-12 36,-2 23,8 Z" fill={dark ? '#FF8A80' : '#C9302C'} />;
  const y = mood === 'sad' ? 4 : 0;
  return <>
    {[-23, 23].map(x => <g key={x}>
      <ellipse cx={x} cy={y - 1} rx="7" ry="8.5" fill={color} />
      <circle cx={x + 2.5} cy={y - 4} r="2.4" fill={dark ? ink : '#FFFFFF'} />
    </g>)}
    {mood === 'sad' && <path d="M-33,-8 L-20,-15 M33,-8 L20,-15" {...line} />}
  </>;
}

function Face({ coat, mood }: { coat: Coat; mood: Mood }) {
  const face = coatColors[coat.face].hex, marks = coatColors[coat.ears].hex;
  const mouth = mood === 'sad' ? 'M0,19 V24 M-9,31 Q0,20 9,31'
    : mood === 'smitten' ? 'M0,19 V22 M-9,22 Q0,25 9,22 Q8,34 0,34 Q-8,34 -9,22 Z'
      : 'M0,19 V23 M-9,23 Q-5,29 0,23 Q5,29 9,23';
  return <>
    <path d={head} fill={face} stroke={outline} strokeWidth="1.5" />
    <path d={ears} fill={marks} />
    <path d="M-40,-39 L-40,-25 L-27,-33 Z M40,-39 L40,-25 L27,-33 Z" fill="#FF9C8F" stroke="#FF9C8F" strokeWidth="3" strokeLinejoin="round" />
    <path d="M-3.5,-36.4 Q0,-37 3.5,-36.4 Q3,-24 0,-18 Q-3,-24 -3.5,-36.4 Z M-13,-34.6 L-8,-35.6 Q-8,-28 -10.5,-23 Q-14,-28 -13,-34.6 Z M13,-34.6 L8,-35.6 Q8,-28 10.5,-23 Q14,-28 13,-34.6 Z M-51.5,4 Q-43,5 -37,10 Q-46,12 -53,11 Z M51.5,4 Q43,5 37,10 Q46,12 53,11 Z" fill={marks} />
    <path d="M0,12 C10,7 25,12 25,24 C25,35 12,40 0,40 C-12,40 -25,35 -25,24 C-25,12 -10,7 0,12 Z" fill={coat.face === 'cream' ? '#FFFFFF' : blush} />
    <path d="M-6,11 Q0,8.5 6,11 Q5,17 0,19 Q-5,17 -6,11 Z" fill={nose} />
    <path d={mouth} fill={mood === 'smitten' ? nose : 'none'} stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <Eyes mood={mood} dark={isDark(coat)} />
  </>;
}

const whiskers = <path d="M-34,24 L-64,19 M-34,29 L-63,32 M34,24 L64,19 M34,29 L63,32" stroke={ink} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />;
const paws = [-46, 46].map(x => <g key={x} transform={`translate(${x},41)`}>
  <path d="M-15,-3 Q-15,-13 0,-13 Q15,-13 15,-3 V4 Q15,14 0,14 Q-15,14 -15,4 Z" fill={blush} />
  <path d="M-5,5 V12 M5,5 V12" stroke="#D9A679" strokeWidth="2.4" strokeLinecap="round" />
</g>);

export const brandCoat: Coat = { face: 'marmalade', ears: 'ginger' };

/** The app mark: a cat's head. */
export function TabbyMark() {
  return <svg className="tb-mark" viewBox="-58 -56 116 100" aria-hidden="true"><Face coat={brandCoat} mood="content" /></svg>;
}

/** A cat's head and whiskers, used as the profile preview. */
export function TabbyPortrait({ coat }: { coat: Coat }) {
  const label = `A tabby with a ${coatColors[coat.face].label.toLowerCase()} face and ${coatColors[coat.ears].label.toLowerCase()} ears`;
  return <svg className="tb-portrait" viewBox="-68 -56 136 100" role="img" aria-label={label}><Face coat={coat} mood="content" />{whiskers}</svg>;
}

/** A cat resting its paws on the edge below it. */
export function TabbyPeek({ coat, mood, className = '' }: { coat: Coat; mood: Mood; className?: string }) {
  return <svg className={'tb-peek ' + className} viewBox="-68 -54 136 112" role="img" aria-label={`Your tabby is ${moodText[mood]}`}>
    <Face coat={coat} mood={mood} />{whiskers}{paws}
  </svg>;
}

/** A person's profile picture: their coat and first initial. */
export function CatAvatar({ name, coat, size }: { name: string; coat: Coat; size?: 'small' | 'large' }) {
  return <svg className={'tb-avatar ' + (size ?? '')} viewBox="-58 -56 116 100" aria-hidden="true">
    <path d={head} fill={coatColors[coat.face].hex} stroke={outline} strokeWidth="2.5" />
    <path d={ears} fill={coatColors[coat.ears].hex} />
    <text x="0" y="17" textAnchor="middle" fill={isDark(coat) ? '#FFFFFF' : ink}>{name.trim().slice(0, 1).toUpperCase() || '?'}</text>
  </svg>;
}

/** Tapered stripes growing from the right edge of a card. */
export function FurStripes() {
  const id = useId();
  return <svg className="tb-fur" viewBox="0 0 400 200" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs><path id={id} d="M400,-9 C334,-10 290,5 270,20 C310,20 350,14 400,14 Z" /></defs>
    {[[20, 1], [56, .7], [92, .9], [128, .6], [164, .84]].map(([y, scale]) =>
      <use key={y} href={'#' + id} transform={`translate(${400 - 400 * scale} ${y}) scale(${scale} 1)`} />)}
  </svg>;
}
