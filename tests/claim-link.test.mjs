// A claim link gives an existing person's history to a new sign-in email.
// Runs the real auth, join and ledger code against every migration.
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import { build } from 'esbuild';
import { strict as assert } from 'node:assert';
const sql = new PGlite();
await sql.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema storage; create schema auth;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text, owner_id text);
  create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
  create function auth.jwt() returns jsonb language sql as $$ select jsonb_build_object('email', current_setting('test.email')) $$;
`);
for (const name of (await readdir('supabase/migrations')).sort()) await sql.exec(await readFile('supabase/migrations/' + name, 'utf8'));
await sql.exec('grant tabby_app to postgres');
const asApp = run => sql.transaction(async tx => { await tx.exec('set local role tabby_app'); return run(tx); });
class Statement {
  constructor(query, params = []) { this.query = query; this.params = params; }
  bind(...params) { return new Statement(this.query, params); }
  execute(tx) { let i = 0; return tx.query(this.query.replace(/\?/g, () => '$' + ++i), this.params); }
  async run() { return { meta: { changes: (await asApp(tx => this.execute(tx))).affectedRows ?? 0 } }; }
  async first() { return (await asApp(tx => this.execute(tx))).rows[0] ?? null; }
  async all() { return { results: (await asApp(tx => this.execute(tx))).rows }; }
}
globalThis.testDatabase = { prepare: q => new Statement(q), batch: list => asApp(async tx => { for (const s of list) await s.execute(tx); }) };
globalThis.testEnv = { TABBY_LEGACY_NATHAN: 'nathan@example.test', TABBY_LEGACY_JOSH: 'josh@example.test', TABBY_ORIGIN: 'https://tabby.example.test' };
const mocks = {
  'cloudflare:workers': 'export const env = globalThis.testEnv;',
  'next/server': 'export const NextResponse = {json:(body,opts)=>Response.json(body,opts)};',
  'next/navigation': 'export const redirect = () => { throw Error("redirect"); };',
  database: 'export const database = globalThis.testDatabase;',
  receipts: 'export const fileBucket = () => ({});',
  'supabase-auth': 'export const supabaseAuth = async () => ({auth:{getUser:async()=>({data:{user:{id:globalThis.login,email:globalThis.login,email_confirmed_at:"x",user_metadata:{}}},error:null})}});',
};
async function load(path) {
  const out = await build({ entryPoints: [path], bundle: true, write: false, platform: 'node', format: 'esm', plugins: [{ name: 'mocks', setup(b) {
    b.onResolve({ filter: /^(cloudflare:workers|next\/(server|navigation))$/ }, a => ({ path: a.path, namespace: 'mock' }));
    b.onResolve({ filter: /\/(database|receipts|supabase-auth)$/ }, a => ({ path: a.path.split('/').at(-1), namespace: 'mock' }));
    b.onLoad({ filter: /.*/, namespace: 'mock' }, a => ({ contents: mocks[a.path] }));
  } }] });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
}
const [join, invite, shared, friends] = await Promise.all(['friends/join', 'friends/invite', 'shared', 'friends'].map(p => load(`app/api/${p}/route.ts`)));
const { inviteState, inviteStateIn } = await load('lib/claims.ts');
const post = body => new Request('https://example.test/', { method: 'POST', body: JSON.stringify(body) });
const as = email => { globalThis.login = email; };
const joinAs = (email, token, name) => { as(email); return join.POST(post({ token, name })); };
const view = async email => { as(email); const r = await shared.GET(); return { status: r.status, ...await r.json() }; };
const nathan = 'nathan@example.test', oldJosh = 'josh@example.test', newJosh = 'new-josh@example.test', ted = 'ted@example.test';

await sql.query(`insert into ledger_entries (id,type,description,amount_cents,paid_by,nathan_paid_cents,josh_paid_cents,nathan_share_cents,josh_share_cents,balance_delta_cents,expense_date,created_by_user_id,created_by_email,created_at,receipt_key) values ('old','expense','Old',1000,'nathan',1000,0,500,500,-500,'2026-01-01','n',$1,'2026-01-01','receipts/old/a.png')`, [nathan]);
await sql.query(`insert into ot_transactions (id,kind,description,cents,payer,participants,shares,date,creator,created_at) values ('recent','expense','Recent',200,$1,$2,$3,'2026-12-20',$4,'2026-12-20')`, [oldJosh, JSON.stringify([nathan, oldJosh]), JSON.stringify({ [nathan]: 100, [oldJosh]: 100 }), nathan]);
await sql.query(`insert into ot_extra (id,receipt_key) values ('recent','shared/recent/a.png')`);
await sql.query('insert into tabby_private.legacy_receipt_readers values ($1),($2)', [nathan, oldJosh]);
const before = (await sql.query('select * from ledger_entries')).rows;
const claimLink = (token, age = 0) => sql.query('insert into ot_invites (token,owner,created_at,claims) values ($1,$2,$3,$4)', [token, nathan, Date.now() - age, oldJosh]);
const readable = async (email, key) => (await sql.transaction(async tx => { await tx.query(`select set_config('test.email',$1,true)`, [email]); return tx.query('select tabby_private.receipt_access($1,false) ok', [key]); })).rows[0].ok;

assert.equal((await view(nathan)).legacy.length, 1);
as(nathan); const normal = (await (await invite.POST(post({}))).json()).token;
assert.equal((await joinAs(ted, normal, 'Ted')).status, 200);
const link = 'a'.repeat(32), stale = 'b'.repeat(32);
await claimLink(link); await claimLink(stale, 8 * 86400000);

assert.deepEqual(await inviteStateIn('/?invite=' + link), { problem: null, person: 'Josh', usedBy: null }); // opening the page names Josh and uses nothing up
assert.match((await inviteState(stale)).problem, /expired/);
assert.deepEqual(await inviteState(normal), { problem: 'This link has already been used', person: null, usedBy: ted });
assert.match((await inviteState('nope')).problem, /doesn’t work/);
assert.equal(await inviteStateIn('/'), null);
// An ordinary link, its code, or a forwarded copy never connects a second person.
const friendRows = async () => (await sql.query('select * from ot_friends order by a,b')).rows;
const friendsBefore = await friendRows();
for (const copy of [normal, normal.slice(0, 4) + '-' + normal.slice(4).toLowerCase()]) assert.equal((await joinAs('forwarded@example.test', copy, 'Stranger')).status, 400);
assert.deepEqual(await friendRows(), friendsBefore);
assert.equal((await view('forwarded@example.test')).status, 403);
as(nathan); const second = (await (await invite.POST(post({}))).json()).token;
assert.deepEqual(await inviteState(second), { problem: null, person: null, usedBy: null });
const joined = [(await joinAs('r1@example.test', second, 'One')).status, (await joinAs('r2@example.test', second, 'Two')).status];
assert.deepEqual(joined, [200, 400]);
assert.equal((await joinAs(newJosh, stale, 'Josh')).status, 400); // expired
const refused = await joinAs(ted, link, 'Ted'); // an existing person keeps their own tabs
assert.equal(refused.status, 400); assert.match((await refused.json()).error, /already in use/);
assert.equal((await joinAs(nathan, link, 'Nathan')).status, 400);
assert.equal((await view(newJosh)).status, 403);
assert.equal(await readable(newJosh, 'receipts/old/a.png'), false);

assert.equal((await joinAs(newJosh, link, 'Josh')).status, 200);
const josh = await view(newJosh);
assert.deepEqual([josh.legacy.map(e => e.id), josh.transactions.map(t => t.id)], [['old'], ['recent']]);
for (const key of ['receipts/old/a.png', 'shared/recent/a.png']) {
  assert.equal(await readable(newJosh, key), true);
  assert.equal(await readable(nathan, key), true);
  assert.equal(await readable(ted, key), false);
  assert.equal(await readable('stranger@example.test', key), false);
}
assert.deepEqual(await inviteState(link), { problem: 'This link has already been used', person: null, usedBy: oldJosh });
assert.equal((await joinAs('thief@example.test', link, 'Thief')).status, 400); // one use
assert.equal((await view('thief@example.test')).status, 403);
assert.equal((await view(ted)).legacy, null);

as(nathan);
assert.deepEqual((await (await friends.GET()).json()).friends.map(f => f.name).sort(), ['Josh', 'One', 'Ted']); // one Josh, not two
as(newJosh);
assert.equal((await shared.POST(post({ kind: 'expense', description: 'New', cents: 100, payer: oldJosh, participants: [oldJosh, nathan], date: '2027-01-01' }))).status, 201);
assert.equal((await view(nathan)).transactions.length, 2);
assert.deepEqual((await sql.query('select * from ledger_entries')).rows, before);
console.log('A claim link moves history to any email once, and to nobody else.');
