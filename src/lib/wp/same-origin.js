import { NextResponse } from 'next/server';

// NextRequest.url is the application request origin. Do not expand this trust
// boundary with caller-supplied forwarded-host/proto headers. Deployments must
// preserve the public origin when constructing requests at their proxy.
export function sameOrigin(request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;

  const origin = request.headers.get('origin');
  if (!origin) return site === 'same-origin';
  try {
    const source = new URL(origin);
    return source.origin === origin && source.origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

/** The only refusal a rejected write gives. Deliberately says nothing useful. */
export function forbidden() {
  return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
}
