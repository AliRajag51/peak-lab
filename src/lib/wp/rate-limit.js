// Minimal in-process sliding-window rate limiter.
//
// This guards the cart proxy so nobody can script unlimited WooCommerce session
// rows into wp_woocommerce_sessions. It is per Node process, which is fine for a
// single instance. If you scale to more than one instance, swap the Map for Redis
// (or Upstash) and keep the same interface.

const buckets = new Map();

export function rateLimit(key, { max = 30, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((time) => now - time < windowMs);

  if (hits.length >= max) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000)) };
  }

  hits.push(now);
  buckets.set(key, hits);

  // Opportunistic cleanup so the Map cannot grow without bound.
  if (buckets.size > 5000) {
    for (const [bucketKey, times] of buckets) {
      if (!times.length || now - times[times.length - 1] > windowMs) buckets.delete(bucketKey);
    }
  }

  return { ok: true };
}

export function clientKey(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip');
  return ip || 'local';
}

export function tooManyRequests(retryAfter) {
  return new Response(JSON.stringify({ error: 'Too many requests. Slow down.' }), {
    status: 429,
    headers: { 'Content-Type': 'application/json', 'Retry-After': String(retryAfter) },
  });
}
