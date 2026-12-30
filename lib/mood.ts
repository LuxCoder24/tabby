export type Mood = 'happy' | 'sad' | 'content' | 'smitten' | 'asleep';

export const isNight = (date: Date) => date.getHours() >= 22 || date.getHours() < 7;

export function moodFor({ net, night, justPaid }: { net: number; night: boolean; justPaid: boolean }): Mood {
  if (justPaid) return 'smitten';
  if (night) return 'asleep';
  return net > 0 ? 'happy' : net < 0 ? 'sad' : 'content';
}

type Payment = { kind: string; receiver: string | null; creator: string; created_at?: string };

// The newest payment someone else recorded as sent to me.
export const latestPaymentTo = (rows: Payment[], me: string) => rows
  .filter(row => row.kind === 'settlement' && row.receiver === me && row.creator !== me)
  .reduce((latest, row) => (row.created_at ?? '') > latest ? row.created_at! : latest, '');
