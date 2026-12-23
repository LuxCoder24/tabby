import { NextResponse } from 'next/server';
import { getTabbyUser } from '../../../auth';
import { authorize, db, emailOf } from '../../../../lib/shared';
import { fileBucket } from '../../../../lib/ledger';
import { writeShared } from '../../../../lib/shared-write';
export async function PATCH(request:Request,ctx:{params:Promise<{id:string}>}){const user=await getTabbyUser();if(!user||!await authorize(user))return NextResponse.json({error:'Access required.'},{status:403});try{const result=await writeShared(request,emailOf(user),(await ctx.params).id);return NextResponse.json(result,{status:result.status});}catch{return NextResponse.json({error:'Could not save changes.'},{status:500});}}
export async function DELETE(_request:Request,ctx:{params:Promise<{id:string}>}) {
  const user = await getTabbyUser();
  if (!user || !await authorize(user)) return NextResponse.json({error:'Access required.'},{status:403});
  const {id} = await ctx.params;
  const receipt = await db().prepare(`
    DELETE FROM ot_transactions t WHERE id=? AND creator=?
    RETURNING (SELECT e.receipt_key FROM ot_extra e WHERE e.id=t.id) AS receipt_key
  `).bind(id,emailOf(user)).first<{receipt_key:string|null}>();
  if (!receipt) return NextResponse.json({error:'Only the person who added this transaction can delete it.'},{status:403});
  if (receipt.receipt_key) await fileBucket().delete(receipt.receipt_key).catch(()=>{});
  return NextResponse.json({ok:true});
}
