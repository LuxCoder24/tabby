import { env } from 'cloudflare:workers';
import { createClient } from '@supabase/supabase-js';

export function fileBucket() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new Error('Missing Tabby storage configuration');
  const bucket = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from('tabby-receipts');
  return {
    async put(key: string, stream: ReadableStream, opts: { httpMetadata: { contentType: string } }) {
      const data = await new Response(stream).blob();
      const result = await bucket.upload(key, data, {
        contentType: opts.httpMetadata.contentType,
        upsert: false,
      });
      if (result.error) throw result.error;
    },
    async get(key: string) {
      const result = await bucket.download(key);
      if (result.error) return null;
      return { body: result.data.stream() };
    },
    async delete(key: string) {
      const result = await bucket.remove([key]);
      if (result.error) throw result.error;
    },
  };
}
