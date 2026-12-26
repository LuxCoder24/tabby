import { db, friends } from './shared';
import { equalSplit, validAmounts } from './shared-math';
import { fileBucket } from './ledger';
export async function writeShared(request:Request,me:string,id?:string){
 const multipart=request.headers.get('content-type')?.includes('multipart/form-data');
 const form=multipart?await request.formData():null;
 const data= (form?JSON.parse(String(form.get('data'))):await request.json()) as {kind?:string;description?:string;cents?:number;payer?:string;receiver?:string;participants?:string[];date?:string;shares?:unknown;paid?:unknown;note?:string;removeReceipt?:unknown};
 const cents=data.cents;const date=data.date;const payer=data.payer;
 if(!Number.isSafeInteger(cents)||!cents||cents<1||cents>100000000||!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return {error:'Check the amount and date.',status:400};
 const existing=id?await db().prepare('SELECT * FROM ot_transactions WHERE id=? AND creator=?').bind(id,me).first<{kind:string;participants:string}>():null;
 if(id&&!existing)return {error:'Only the creator can edit this entry.',status:403};
 const connected=new Set([me,...(await friends(me)).map(p=>p.email),...(existing?JSON.parse(existing.participants):[])]);
 const people=Array.isArray(data.participants)?[...new Set(data.participants)]:[];
 if(people.length<2||people.length>30||!people.includes(me)||people.some(p=>typeof p!=='string'||!connected.has(p))||!payer||!people.includes(payer))return {error:'Choose friends and a payer.',status:400};
 const kind=data.kind==='settlement'?'settlement':'expense';
 if(existing&&existing.kind!==kind)return {error:'Cannot change transaction type.',status:400};
 if(kind==='settlement'&&(people.length!==2||!data.receiver||!people.includes(data.receiver)||data.receiver===payer))return {error:'Choose who paid and received the payment.',status:400};
 const description=kind==='settlement'?'Payment':typeof data.description==='string'?data.description.trim().slice(0,100):'';
 if(!description)return {error:'Enter a description.',status:400};
 const shares=kind==='expense'?(data.shares??equalSplit(cents,people)):{};
 const paid=kind==='expense'?(data.paid??{[payer]:cents}):{};
 if(kind==='expense'&&(!validAmounts(shares,people,cents)||!validAmounts(paid,people,cents)))return {error:'Payments and shares must each add up to the total.',status:400};
 const entryId=id??crypto.randomUUID();const file=form?.get('receipt');
 let receipt:{key:string;name:string;type:string}|null=null;
 if(file instanceof File&&file.size){if(file.size>8*1024*1024||!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type))return {error:'Use a JPG, PNG, WebP or PDF under 8 MB.',status:400};receipt={key:`shared/${entryId}/${crypto.randomUUID()}`,name:file.name.slice(0,120),type:file.type};await fileBucket().put(receipt.key,file.stream(),{httpMetadata:{contentType:file.type}});}
 const note=typeof data.note==='string'?data.note.trim().slice(0,300):null;
 const old=id?await db().prepare('SELECT receipt_key FROM ot_extra WHERE id=?').bind(id).first<{receipt_key:string|null}>():null;
 const dropReceipt=!!id&&!receipt&&data.removeReceipt===true;
 const args=[description,cents,payer,kind==='settlement'?data.receiver:null,JSON.stringify(people),JSON.stringify(shares),date];
 try {
 await db().batch([id?db().prepare('UPDATE ot_transactions SET description=?,cents=?,payer=?,receiver=?,participants=?,shares=?,date=? WHERE id=? AND creator=?').bind(...args,id,me):db().prepare('INSERT INTO ot_transactions (description,cents,payer,receiver,participants,shares,date,id,kind,creator,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(...args,entryId,kind,me,new Date().toISOString()),db().prepare('INSERT INTO ot_extra (id,paid,note,receipt_key,receipt_name,receipt_type) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET paid=excluded.paid,note=excluded.note,receipt_key=coalesce(excluded.receipt_key,ot_extra.receipt_key),receipt_name=coalesce(excluded.receipt_name,ot_extra.receipt_name),receipt_type=coalesce(excluded.receipt_type,ot_extra.receipt_type)').bind(entryId,JSON.stringify(paid),note,receipt?.key??null,receipt?.name??null,receipt?.type??null),...(dropReceipt?[db().prepare('UPDATE ot_extra SET receipt_key=NULL,receipt_name=NULL,receipt_type=NULL WHERE id=?').bind(entryId)]:[])]);
 } catch (error) {
  if (receipt) await fileBucket().delete(receipt.key).catch(()=>{});
  throw error;
 }
 if((receipt||dropReceipt)&&old?.receipt_key)await fileBucket().delete(old.receipt_key).catch(()=>{});
 return {ok:true,status:id?200:201};
}
