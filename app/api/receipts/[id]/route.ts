import { NextResponse } from 'next/server';
import { getTabbyUser, isLegacyUser } from '../../../auth';
import { fileBucket, getReceiptMeta } from '../../../../lib/ledger';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getTabbyUser();
  if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!isLegacyUser(user)) {
    return NextResponse.json({ error: 'This account does not have access.' }, { status: 403 });
  }

  const { id } = await context.params;
  const meta = await getReceiptMeta(id);
  if (!meta) return NextResponse.json({ error: 'Receipt not found.' }, { status: 404 });
  const object = await fileBucket().get(meta.key);
  if (!object) return NextResponse.json({ error: 'Receipt not found.' }, { status: 404 });

  return new Response(object.body as ReadableStream, {
    headers: {
      'Content-Type': meta.type,
      'Content-Disposition': `inline; filename="${meta.name.replace(/["\r\n]/g, '')}"`,
      'Cache-Control': 'private, max-age=300',
    },
  });
}
