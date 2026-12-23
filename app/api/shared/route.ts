import { NextResponse } from 'next/server';
import { getTabbyUser, isLegacyUser } from '../../auth';
import { authorize, db, emailOf } from '../../../lib/shared';
import { listEntries } from '../../../lib/ledger';
import { writeShared } from '../../../lib/shared-write';
export const dynamic='force-dynamic';
export async function GET(){const user=await getTabbyUser();if(!user||!await authorize(user))return NextResponse.json({error:'Access required.'},{status:403});const email=emailOf(user);
 const result=await db().prepare('SELECT t.*,e.paid,e.note,e.receipt_name FROM ot_transactions t LEFT JOIN ot_extra e ON t.id=e.id WHERE EXISTS (SELECT 1 FROM jsonb_array_elements_text(t.participants::jsonb) AS participant(value) WHERE value=?) ORDER BY date DESC, created_at DESC').bind(email).all();
 const legacy=isLegacyUser(user)?await listEntries():null;
 return NextResponse.json({transactions:result.results,legacy});
}
export async function POST(request:Request){const user=await getTabbyUser();if(!user||!await authorize(user))return NextResponse.json({error:'Access required.'},{status:403});try{const result=await writeShared(request,emailOf(user));return NextResponse.json(result,{status:result.status});}catch(e){console.error(e);return NextResponse.json({error:'Could not save this expense.'},{status:500});}}
