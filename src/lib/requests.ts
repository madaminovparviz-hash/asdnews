import 'server-only';

export const reply = (status: number, data: unknown = { ok: status < 400 }) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
export async function readBody(req: Request) {
  const origin = req.headers.get('origin');
  if (
    !origin ||
    !/^https?:/.test(origin) ||
    new URL(origin).host !== req.headers.get('host') ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0,
    body = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 32768) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
  return JSON.parse(body + decoder.decode());
}
// Trust only a proxy configured to overwrite X-Real-IP. Bound memory per process.
const buckets = new Map<string, { until: number; count: number }>();
export function limited(req: Request, scope: 'login' | 'form') {
  const ip = process.env.TRUST_PROXY === '1' ? req.headers.get('x-real-ip') : 'local';
  const key = scope + ':' + (ip || 'unknown');
  const now = Date.now();
  if (buckets.size > 3000) {
    for (const [id, b] of buckets) if (b.until <= now) buckets.delete(id);
    if (buckets.size > 3000 && !buckets.has(key)) return true;
  }
  let bucket = buckets.get(key);
  if (!bucket || bucket.until <= now) {
    bucket = { until: now + 5 * 60000, count: 0 };
    buckets.set(key, bucket);
  }
  return ++bucket.count > (scope === 'login' ? 10 : 8);
}
