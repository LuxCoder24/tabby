import { NextResponse } from 'next/server';
import { getTabbyUser } from '../../../auth';
import { authorize, db, emailOf } from '../../../../lib/shared';
import { newInviteCode } from '../../../../lib/invite-code';
import { inviteLink } from '../../../../lib/site-url';
export async function POST(request:Request) {
 const user = await getTabbyUser();
 if (!user || !await authorize(user)) return NextResponse.json({error:'Access required.'},{status:403});
 const token = newInviteCode();
 await db().prepare('INSERT INTO ot_invites (token,owner,created_at) VALUES (?,?,?)').bind(token,emailOf(user),Date.now()).run();
 return NextResponse.json({token,url:inviteLink(token, request)});
}
