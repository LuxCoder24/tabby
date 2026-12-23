import { NextResponse } from 'next/server';
import { getTabbyUser } from '../../../auth';
import { db, emailOf } from '../../../../lib/shared';
export async function POST(request:Request) {
 const user = await getTabbyUser();
 if (!user) return NextResponse.json({error:'Sign in first.'},{status:401});
 const data = await request.json() as {token?:string;name?:string};
 const token = typeof data.token === 'string' ? data.token : '';
 const name = typeof data.name === 'string' ? data.name.trim().replace(/\s+/g,' ').slice(0,50) : '';
 if (!name) return NextResponse.json({error:'Enter your name.'},{status:400});
 const email = emailOf(user);
 const used = await db().prepare(`
   WITH claimed AS (
     UPDATE ot_invites SET used_by=?
     WHERE token=? AND used_by IS NULL AND created_at >= ? AND owner <> ?
     RETURNING owner
   ), registered AS (
     INSERT INTO ot_users (email,name)
     SELECT ?,? FROM claimed ON CONFLICT DO NOTHING
     RETURNING email
   ), linked AS (
     INSERT INTO ot_friends (a,b)
     SELECT least(owner,?),greatest(owner,?) FROM claimed ON CONFLICT DO NOTHING
     RETURNING a
   )
   SELECT owner FROM claimed
 `).bind(email,token,Date.now()-7*86400000,email,email,name,email,email).first();
 if (!used) return NextResponse.json({error:'This invite is invalid or has expired.'},{status:400});
 return NextResponse.json({ok:true});
}
