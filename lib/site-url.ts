import { env } from 'cloudflare:workers';

export function siteOrigin(request?: Request) {
  const url = env.TABBY_ORIGIN ?? request?.url;
  if (!url) throw new Error('Missing Tabby origin');
  return new URL(url).origin;
}

export function invitePath(token: string) {
  return `/?invite=${encodeURIComponent(token)}`;
}

export function inviteLink(token: string, request: Request) {
  return new URL(invitePath(token), siteOrigin(request)).href;
}
