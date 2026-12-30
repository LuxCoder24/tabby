import { NextResponse } from 'next/server';
import { getTabbyUser } from '../../auth';
import { authorize, db, emailOf } from '../../../lib/shared';
import { isCoatColor } from '../../../lib/coats';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  const user = await getTabbyUser();
  if (!user || !await authorize(user)) return NextResponse.json({ error: 'Access required.' }, { status: 403 });
  const data = await request.json().catch(() => null) as { face?: unknown; ears?: unknown } | null;
  if (!isCoatColor(data?.face) || !isCoatColor(data?.ears)) {
    return NextResponse.json({ error: 'Choose a face color and an ear color.' }, { status: 400 });
  }
  const { face, ears } = data;
  try {
    await db().prepare('UPDATE ot_users SET tabby_face=?, tabby_ears=? WHERE email=?').bind(face, ears, emailOf(user)).run();
  } catch {
    return NextResponse.json({ error: 'Could not save your tabby. Try again.' }, { status: 500 });
  }
  return NextResponse.json({ coat: { face, ears } });
}
