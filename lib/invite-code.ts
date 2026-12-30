// An invite is one short code. The invite link carries the same code. No 0, 1, I
// or O, so a code read aloud or copied by hand can't be mistaken for another.
const letters = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const length = 8;

export function newInviteCode() {
  return [...crypto.getRandomValues(new Uint8Array(length))].map(byte => letters[byte % letters.length]).join('');
}

export const showInviteCode = (code: string) => code.slice(0, 4) + '-' + code.slice(4);

// People type codes in any case, with or without the dash. Links made before
// codes existed carry a long token, which is matched exactly.
export function readInviteCode(typed: string) {
  const code = typed.replace(/[\s-]/g, '').toUpperCase();
  return code.length === length ? code : typed.trim();
}
