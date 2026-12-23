import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { authSettings, sessionCookieOptions } from './lib/supabase-auth';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = authSettings();
  const supabase = createServerClient(url, key, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
      },
    },
  });
  if (request.cookies.getAll().some(cookie => cookie.name.startsWith('sb-'))) {
    await supabase.auth.getUser();
  }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/', '/api/:path*'] };
