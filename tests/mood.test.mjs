import { build } from 'esbuild';
import { strict as assert } from 'node:assert';
const load = async path => {
  const { outputFiles } = await build({ entryPoints: [path], bundle: true, write: false, format: 'esm' });
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
};
const { isNight, latestPaymentTo, moodFor } = await load('lib/mood.ts');
const { coatFor } = await load('lib/coats.ts');
const at = (hour, minute = 0) => new Date(2026, 0, 1, hour, minute);
assert.deepEqual([at(21, 59), at(22), at(3), at(6, 59), at(7)].map(isNight), [false, true, true, true, false]);
const mood = (net, night = false, justPaid = false) => moodFor({ net, night, justPaid });
assert.deepEqual([mood(1), mood(-1), mood(0), mood(-1, true), mood(-1, true, true)], ['happy', 'sad', 'content', 'asleep', 'smitten']);
const payment = (receiver, creator, created_at, kind = 'settlement') => ({ kind, receiver, creator, created_at });
assert.equal(latestPaymentTo([
  payment('me', 'sam', '2026-01-02'), payment('me', 'sam', '2026-01-01'),
  payment('me', 'me', '2026-01-05'), payment('sam', 'sam', '2026-01-06'), payment(null, 'sam', '2026-01-07', 'expense'),
], 'me'), '2026-01-02');
assert.deepEqual(coatFor('a@b.c', 'silver', 'midnight'), { face: 'silver', ears: 'midnight' });
assert.deepEqual(coatFor('a@b.c'), coatFor('a@b.c', 'silver', null));
console.log('Cat moods, payment reactions and starter colors passed.');
