import { NextResponse } from 'next/server';
import { getTabbyUser } from '../../../auth';
import { db, emailOf } from '../../../../lib/shared';
import { readInviteCode } from '../../../../lib/invite-code';
export async function POST(request:Request) {
 const user = await getTabbyUser();
 if (!user) return NextResponse.json({error:'Sign in first.'},{status:401});
 const data = await request.json().catch(() => ({})) as {token?:string;name?:string};
 const token = typeof data.token === 'string' ? readInviteCode(data.token) : '';
 const name = typeof data.name === 'string' ? data.name.trim().replace(/\s+/g,' ').slice(0,50) : '';
 if (!name) return NextResponse.json({error:'Enter your name.'},{status:400});
 const email = emailOf(user);
 const used = await db().prepare(`
   WITH claimed AS (
     UPDATE ot_invites SET used_by=?
     WHERE token=? AND used_by IS NULL AND created_at >= ? AND owner <> ?
       -- A claim link must not replace the tabs of someone already on Tabby.
       AND (claims IS NULL OR claims = ? OR NOT EXISTS (SELECT 1 FROM ot_users WHERE email=?))
     RETURNING owner, COALESCE(claims, ?) AS person
   ), registered AS (
     INSERT INTO ot_users (email,name)
     SELECT person,? FROM claimed ON CONFLICT DO NOTHING
     RETURNING email
   ), linked AS (
     INSERT INTO ot_friends (a,b)
     SELECT least(owner,person),greatest(owner,person) FROM claimed ON CONFLICT DO NOTHING
     RETURNING a
   )
   SELECT owner, (SELECT name FROM ot_users WHERE ot_users.email=claimed.owner) AS friend FROM claimed
 `).bind(email,token,Date.now()-7*86400000,email,email,email,email,name).first<{friend:string|null}>();
 if (!used) {
   const own = await db().prepare('SELECT token FROM ot_invites WHERE token=? AND owner=?').bind(token,email).first();
   const claim = await db().prepare('SELECT token FROM ot_invites WHERE token=? AND claims IS NOT NULL AND used_by IS NULL AND created_at >= ?').bind(token,Date.now()-7*86400000).first();
   if (claim && !own) return NextResponse.json({error:'This link is for someone new to Tabby, and this account is already in use. Switch account to use it.'},{status:400});
   return NextResponse.json({error:own ? 'That’s your own code. Send it to a friend instead.' : 'That code isn’t right, or it was already used or has expired. Ask your friend for a new one.'},{status:400});
 }
 return NextResponse.json({ok:true,friend:used.friend});
}
