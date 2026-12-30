export const coatColors = {
  marmalade: { label: 'Marmalade', hex: '#FA8A2B' },
  ginger: { label: 'Ginger', hex: '#DD5E0C' },
  peach: { label: 'Peach', hex: '#FFC48F' },
  cream: { label: 'Cream', hex: '#F6E3CB' },
  white: { label: 'White', hex: '#FFFFFF' },
  silver: { label: 'Silver', hex: '#C5CBD3' },
  cocoa: { label: 'Cocoa', hex: '#8A5A3A' },
  midnight: { label: 'Midnight', hex: '#3A2A22' },
} as const;

export type CoatColor = keyof typeof coatColors;
export type Coat = { face: CoatColor; ears: CoatColor };
export const coatNames = Object.keys(coatColors) as CoatColor[];

export const isCoatColor = (value: unknown): value is CoatColor =>
  typeof value === 'string' && Object.hasOwn(coatColors, value);

// Until someone picks colors they get an orange-family coat. It is derived from
// their email, so everyone sees the same cat for the same person.
const starters: Coat[] = [
  { face: 'marmalade', ears: 'ginger' },
  { face: 'peach', ears: 'marmalade' },
  { face: 'white', ears: 'marmalade' },
  { face: 'cream', ears: 'cocoa' },
  { face: 'ginger', ears: 'cocoa' },
];

export function coatFor(email: string, face?: unknown, ears?: unknown): Coat {
  if (isCoatColor(face) && isCoatColor(ears)) return { face, ears };
  const sum = [...email].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) >>> 0, 0);
  return starters[sum % starters.length];
}
