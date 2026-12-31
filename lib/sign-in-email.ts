import { cookies } from 'next/headers';

// Remembers the email between sign-in steps, so it stays out of URLs and logs.
const name = 'tabby_sign_in_email';

export async function signInEmail() {
  return (await cookies()).get(name)?.value ?? '';
}

export async function rememberSignInEmail(email: string) {
  (await cookies()).set(name, email, { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 3600 });
}

export async function forgetSignInEmail() {
  (await cookies()).delete({ name, path: '/' });
}
