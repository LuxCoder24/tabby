import { safeReturnPath } from '../../auth';
import { siteOrigin } from '../../../lib/site-url';
import { supabaseAuth } from '../../../lib/supabase-auth';

export async function POST(request: Request) {
  const origin = siteOrigin(request);
  if (request.headers.get('origin') !== origin) return new Response('Forbidden', { status: 403 });
  const form = await request.formData();
  const client = await supabaseAuth();
  await client.auth.signOut({ scope: 'local' });
  const login = new URL('/login', origin);
  login.searchParams.set('next', safeReturnPath(String(form.get('next') ?? '/')));
  return Response.redirect(login, 303);
}
