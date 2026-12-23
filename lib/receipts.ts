import { supabaseAuth } from './supabase-auth';

async function receiptBucket() {
  return (await supabaseAuth()).storage.from('tabby-receipts');
}

export function fileBucket() {
  return {
    async put(key: string, stream: ReadableStream, opts: { httpMetadata: { contentType: string } }) {
      const bucket = await receiptBucket();
      const result = await bucket.upload(key, await new Response(stream).blob(), {
        contentType: opts.httpMetadata.contentType,
        upsert: false,
      });
      if (result.error) throw result.error;
    },
    async get(key: string) {
      const bucket = await receiptBucket();
      const result = await bucket.download(key);
      if (result.error) return null;
      return { body: result.data.stream() };
    },
    async delete(key: string) {
      const bucket = await receiptBucket();
      const result = await bucket.remove([key]);
      if (result.error) throw result.error;
    },
  };
}
