import { NextResponse } from 'next/server';
import { getTabbyUser } from '../../auth';
import { authorize, emailOf, friends } from '../../../lib/shared';
export const dynamic = 'force-dynamic';
export async function GET() {
 const user = await getTabbyUser();
 if (!user || !await authorize(user)) return NextResponse.json({error:'Access required.'},{status:403});
 return NextResponse.json({friends:await friends(emailOf(user))});
}
