import { env } from 'cloudflare:workers';

export function legacyAccounts() {
  const nathan = env.TABBY_LEGACY_NATHAN?.trim().toLowerCase();
  const josh = env.TABBY_LEGACY_JOSH?.trim().toLowerCase();
  return nathan && josh && nathan !== josh ? { nathan, josh } : null;
}
