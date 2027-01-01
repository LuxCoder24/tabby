import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { strict as assert } from 'node:assert';
const sql = new PGlite();
await sql.exec(`
  create role anon;
  create role authenticated;
  create role service_role;
  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]
  );
`);
for (const name of ['20261223000100_tabby', '20261223212756_tabby_worker_scoped_database_permissions', '20261230185433_tabby_coat_colors']) {
 await sql.exec(await readFile(`supabase/migrations/${name}.sql`, 'utf8'));
}
// The full claim link migration needs Supabase Auth and Storage; claim-link.test.mjs runs it.
await sql.exec('alter table public.ot_invites add column claims text');
class Statement {
 constructor(query, params=[]) { this.query=query; this.params=params; }
 bind(...params){return new Statement(this.query,params)}
 execute(connection) {
   let index=0;
   return connection.query(this.query.replace(/\?/g, () => '$' + ++index), this.params);
 }
 async run(){const x=await this.execute(sql);return {meta:{changes:x.affectedRows??0}}}
 async first(){return (await this.execute(sql)).rows[0] ?? null}
 async all(){return {results:(await this.execute(sql)).rows}}
}
const database = {
 prepare: query => new Statement(query),
 batch: statements => sql.transaction(async tx => {
   for (const statement of statements) await statement.execute(tx);
 }),
};
const files=new Map();
const bucket={put:async (key,stream)=>{files.set(key,await new Response(stream).arrayBuffer());},get:async key=>files.has(key)?{body:new Response(files.get(key)).body}:null,delete:async key=>files.delete(key)};
globalThis.testEnv={TABBY_LEGACY_NATHAN:'nathan@example.test',TABBY_LEGACY_JOSH:'josh@example.test', TABBY_ORIGIN:'https://tabby.example.test'};
globalThis.testDatabase=database;
globalThis.testReceipts=bucket;
const mocks={
 'cloudflare:workers':'export const env = globalThis.testEnv;',
 'next/server':'export const NextResponse = {json:(body,opts)=>Response.json(body,opts)};',
 'database':'export const database = globalThis.testDatabase;',
 'receipts':'export const fileBucket = () => globalThis.testReceipts;',
 'auth':'export const getTabbyUser = async () => globalThis.testUser; export const isLegacyUser = u => ["nathan@example.test","josh@example.test"].includes(u.email);'
};
async function load(path) {
 const result=await build({entryPoints:[path],bundle:true,write:false,platform:'node',format:'esm',plugins:[{name:'mocks',setup(b){b.onResolve({filter:/^(cloudflare:workers|next\/server)$/},a=>({path:a.path,namespace:'mock'}));b.onResolve({filter:/\/(auth|database|receipts)$/},a=>({path:a.path.split('/').at(-1),namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:mocks[a.path],loader:'js'}));}}]});
 return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
}
const invite=await load('app/api/friends/invite/route.ts');
const join=await load('app/api/friends/join/route.ts');
const shared=await load('app/api/shared/route.ts');
const remove=await load('app/api/shared/[id]/route.ts');
const user=email=>({userId:email,email,displayName:email,fullName:null});
const req=body=>new Request('https://example.test/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const n='nathan@example.test', sam='sam@example.test', outsider='other@example.test';
globalThis.testUser=user(n);
let r=await invite.POST(req({})); assert.equal(r.status,200); const {token,url}=await r.json();assert.equal(new URL(url).origin,'https://tabby.example.test');assert.equal(new URL(url).searchParams.get('invite'),token);
globalThis.testUser=user(sam);
r=await join.POST(req({token,name:'Sam'})); assert.equal(r.status,200);
r=await join.POST(req({token,name:'Sam'})); assert.equal(r.status,400);
globalThis.testUser=user(n);
r=await shared.POST(req({kind:'expense',description:'Dinner',cents:1001,payer:n,participants:[n,sam],date:'2026-12-18'}));assert.equal(r.status,201);
r=await shared.GET();let data=await r.json();assert.equal(data.transactions.length,1);const id=data.transactions[0].id;
globalThis.testUser=user(sam);r=await shared.GET();data=await r.json();assert.equal(data.transactions.length,1);
r=await remove.DELETE(req({}),{params:Promise.resolve({id})});assert.equal(r.status,403);
globalThis.testUser=user(outsider);r=await shared.GET();assert.equal(r.status,403);
globalThis.testUser=user(n);r=await remove.DELETE(req({}),{params:Promise.resolve({id})});assert.equal(r.status,200);
r=await shared.GET();data=await r.json();assert.equal(data.transactions.length,0);
console.log('Invite, participant access, expense and deletion checks passed.');
const patch=remove.PATCH;
const alex='alex@example.test';
globalThis.testUser=user(n); r=await invite.POST(req({}));const token2=(await r.json()).token;
globalThis.testUser=user(alex);r=await join.POST(req({token:token2,name:'Alex'}));assert.equal(r.status,200);
globalThis.testUser=user(n);r=await shared.POST(req({kind:'expense',description:'Group lunch',cents:1200,payer:n,participants:[n,sam,alex],date:'2026-12-20',shares:{[n]:400,[sam]:300,[alex]:500},paid:{[n]:700,[sam]:500},note:'Lunch'}));assert.equal(r.status,201);
r=await shared.GET(); const group=(await r.json()).transactions[0];assert.equal(group.note,'Lunch');assert.equal(JSON.parse(group.paid)[sam],500);
globalThis.testUser=user(alex);r=await shared.GET();assert.equal((await r.json()).transactions.length,1);
r=await shared.POST(req({kind:'settlement',cents:200,payer:alex,receiver:sam,participants:[alex,sam],date:'2026-12-20'}));assert.equal(r.status,201); // group participants can settle with one another
r=await patch(req({kind:'expense',description:'Wrong',cents:1200,payer:n,participants:[n,sam,alex],date:'2026-12-20'}),{params:Promise.resolve({id:group.id})});assert.equal(r.status,403);
globalThis.testUser=user(n);r=await patch(req({kind:'expense',description:'Lunch corrected',cents:1300,payer:n,participants:[n,sam,alex],date:'2026-12-20'}),{params:Promise.resolve({id:group.id})});assert.equal(r.status,200);
r=await shared.POST(req({kind:'expense',description:'Invalid split',cents:100,payer:n,participants:[n,sam],date:'2026-12-20',shares:{[n]:50,[sam]:60}}));assert.equal(r.status,400);
// Original data is still available exclusively to the original users.
await sql.query(`INSERT INTO ledger_entries (id,type,description,amount_cents,paid_by,nathan_paid_cents,josh_paid_cents,nathan_share_cents,josh_share_cents,balance_delta_cents,expense_date,created_by_user_id,created_by_email,created_at) VALUES ('old','expense','Old receipt',1000,'nathan',1000,0,500,500,-500,'2026-01-01','n',$1,'2026-01-01')`,[n]);
r=await shared.GET();assert.equal((await r.json()).legacy[0].id,'old');
globalThis.testUser=user(sam);r=await shared.GET();assert.equal((await r.json()).legacy,null);
console.log('Three-person custom split, participant settlement, edit permissions and legacy privacy passed.');

const receiptRoute=await load('app/api/shared/[id]/receipt/route.ts');
globalThis.testUser=user(n);
const form=new FormData();form.set('data',JSON.stringify({kind:'expense',description:'Receipt test',cents:100,payer:n,participants:[n,sam],date:'2026-12-20'}));form.set('receipt',new File(['test receipt'],'receipt.pdf',{type:'application/pdf'}));
r=await shared.POST(new Request('https://example.test/',{method:'POST',body:form}));assert.equal(r.status,201);
r=await shared.GET();const receiptEntry=(await r.json()).transactions.find(t=>t.description==='Receipt test');assert.equal(receiptEntry.receipt_name,'receipt.pdf');
globalThis.testUser=user(sam);r=await receiptRoute.GET(req({}),{params:Promise.resolve({id:receiptEntry.id})});assert.equal(r.status,200);assert.equal(await r.text(),'test receipt');
globalThis.testUser=user(alex);r=await receiptRoute.GET(req({}),{params:Promise.resolve({id:receiptEntry.id})});assert.equal(r.status,404);
globalThis.testUser=user(n);r=await remove.DELETE(req({}),{params:Promise.resolve({id:receiptEntry.id})});assert.equal(r.status,200);assert.equal(files.size,0);
// Editing keeps the receipt unless the creator asks to remove it.
const withReceipt=new FormData();withReceipt.set('data',JSON.stringify({kind:'expense',description:'Removable',cents:100,payer:n,participants:[n,sam],date:'2026-12-20'}));withReceipt.set('receipt',new File(['x'],'x.png',{type:'image/png'}));
r=await shared.POST(new Request('https://example.test/',{method:'POST',body:withReceipt}));assert.equal(r.status,201);
const find=async()=>(await (await shared.GET()).json()).transactions.find(t=>t.description==='Removable');
const removable=await find();const edit={kind:'expense',description:'Removable',cents:100,payer:n,participants:[n,sam],date:'2026-12-20'};const at={params:Promise.resolve({id:removable.id})};
r=await patch(req(edit),at);assert.equal(r.status,200);assert.equal((await find()).receipt_name,'x.png');assert.equal(files.size,1);
globalThis.testUser=user(sam);r=await patch(req({...edit,removeReceipt:true}),at);assert.equal(r.status,403);assert.equal(files.size,1);
globalThis.testUser=user(n);r=await patch(req({...edit,removeReceipt:true}),at);assert.equal(r.status,200);assert.equal((await find()).receipt_name,null);assert.equal(files.size,0);
console.log('Receipt upload, access, removal and deletion checks passed.');

// Friends see a chosen coat. The route changes only the signed-in person's colors.
const coat=await load('app/api/coat/route.ts');const friendsRoute=await load('app/api/friends/route.ts');
globalThis.testUser=user(sam);r=await coat.PUT(req({face:'silver',ears:'midnight',email:n}));assert.equal(r.status,200);
r=await coat.PUT(req({face:'#fff',ears:'midnight'}));assert.equal(r.status,400);
r=await coat.PUT(req({face:'toString',ears:'midnight'}));assert.equal(r.status,400);
globalThis.testUser=user(n);r=await friendsRoute.GET();const seen=(await r.json()).friends;
assert.deepEqual(seen.find(f=>f.email===sam).coat,{face:'silver',ears:'midnight'});assert.ok(seen.find(f=>f.email===alex).coat.face);
assert.equal((await sql.query('SELECT count(*)::int AS n FROM ot_users WHERE tabby_face IS NOT NULL')).rows[0].n,1);
globalThis.testUser=user(outsider);r=await coat.PUT(req({face:'silver',ears:'midnight'}));assert.equal(r.status,403);
// The Worker's database login can change the colors and nothing else about a person.
await sql.exec('SET ROLE tabby_app');
assert.equal((await sql.query("UPDATE ot_users SET tabby_face='cream' WHERE email=$1",[sam])).affectedRows,1);
await assert.rejects(sql.query("UPDATE ot_users SET name='x' WHERE email=$1",[sam]),/permission denied/);
await assert.rejects(sql.query('DELETE FROM ot_users'),/permission denied/);
await sql.exec('RESET ROLE');
console.log('Tabby colors, their visibility and column permissions passed.');

// A code connects two people who already have accounts, once.
globalThis.testUser=user(alex);r=await invite.POST(req({}));const made=await r.json();assert.match(made.token,/^[2-9A-HJ-NP-Z]{8}$/);assert.equal(new URL(made.url).searchParams.get('invite'),made.token);
r=await join.POST(req({token:made.token,name:'Alex'}));assert.equal(r.status,400);assert.match((await r.json()).error,/your own code/);
const typed=` ${made.token.slice(0,4).toLowerCase()}-${made.token.slice(4).toLowerCase()} `;
globalThis.testUser=user(sam);r=await join.POST(req({token:typed,name:'Renamed'}));assert.equal(r.status,200);assert.equal((await r.json()).friend,'Alex');
assert.equal((await sql.query('SELECT name FROM ot_users WHERE email=$1',[sam])).rows[0].name,'Sam');
assert.equal((await sql.query('SELECT 1 FROM ot_friends WHERE a=$1 AND b=$2',[alex,sam])).rows.length,1);
globalThis.testUser=user(outsider);r=await join.POST(req({token:made.token,name:'Outsider'}));assert.equal(r.status,400);
// An expired code fails, and links from before codes still work.
await sql.query('INSERT INTO ot_invites (token,owner,created_at) VALUES ($1,$2,$3)',['ABCD2345',n,Date.now()-8*86400000]);
r=await join.POST(req({token:'ABCD-2345',name:'Outsider'}));assert.equal(r.status,400);
const oldLink=crypto.randomUUID()+crypto.randomUUID();
await sql.query('INSERT INTO ot_invites (token,owner,created_at) VALUES ($1,$2,$3)',[oldLink,n,Date.now()]);
r=await join.POST(req({token:oldLink,name:'Outsider'}));assert.equal(r.status,200);
console.log('Friend code checks passed.');

await sql.close();
