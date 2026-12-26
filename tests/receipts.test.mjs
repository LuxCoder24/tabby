import { createClient } from '@supabase/supabase-js';
import { build } from 'esbuild';
import { strict as assert } from 'node:assert';

// Uses the real Supabase client against a stand-in for Storage that applies the
// bucket's file type rule, which a mocked bucket cannot catch.
const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const stored = new Map();
async function storage(input, init) {
  const request = new Request(input, init);
  const key = new URL(request.url).pathname.replace(/^\/storage\/v1\/object\//, '');
  if (request.method === 'POST') {
    let type = request.headers.get('content-type') ?? '';
    let bytes;
    if (type.startsWith('multipart/form-data')) {
      const file = [...(await request.formData()).values()].find(value => typeof value !== 'string');
      type = file.type || 'application/octet-stream';
      bytes = await file.arrayBuffer();
    } else bytes = await request.arrayBuffer();
    if (!allowed.includes(type)) {
      return Response.json({ statusCode: '415', error: 'invalid_mime_type', message: `mime type ${type} is not supported` }, { status: 400 });
    }
    stored.set(key, { type, bytes });
    return Response.json({ Id: '1', Key: key });
  }
  const file = stored.get(key);
  return file ? new Response(file.bytes, { headers: { 'content-type': file.type } }) : Response.json({ message: 'not found' }, { status: 400 });
}
globalThis.testClient = createClient('https://storage.example.test', 'test-key', { global: { fetch: storage } });

const bundle = await build({
  entryPoints: ['lib/receipts.ts'], bundle: true, write: false, platform: 'node', format: 'esm',
  plugins: [{ name: 'auth', setup(b) {
    b.onResolve({ filter: /supabase-auth$/ }, () => ({ path: 'auth', namespace: 'mock' }));
    b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export const supabaseAuth = async () => globalThis.testClient;' }));
  } }],
});
const { fileBucket } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

for (const type of allowed) {
  const key = `shared/entry/${type.replace('/', '-')}`;
  const file = new File([new Uint8Array([1, 2, 3])], 'receipt', { type });
  await fileBucket().put(key, file.stream(), { httpMetadata: { contentType: type } });
  assert.equal(stored.get(`tabby-receipts/${key}`).type, type);
  const read = await fileBucket().get(key);
  assert.deepEqual([...new Uint8Array(await new Response(read.body).arrayBuffer())], [1, 2, 3]);
}
await assert.rejects(fileBucket().put('shared/entry/html', new Blob(['x']).stream(), { httpMetadata: { contentType: 'text/html' } }));
console.log('Receipt file types and contents survive upload and download.');
