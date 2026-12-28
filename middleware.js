// Vercel Routing Middleware: runs before every request (pages, assets, API) and writes one line to the runtime logs.
export default function middleware(request) {
  const h = request.headers;
  const url = new URL(request.url);
  console.log('[REQ]', JSON.stringify({
    method: request.method,
    path: url.pathname + url.search,
    ip: h.get('x-forwarded-for') ?? h.get('x-real-ip'),
    country: h.get('x-vercel-ip-country'),
    city: decodeURIComponent(h.get('x-vercel-ip-city') ?? ''),
    ua: h.get('user-agent'),
  }));
  // The trip is over: every page leads to the recap on /, and the trip's records are read-only.
  const path = decoded(url.pathname); // /settle.htm%6c is the same page
  if (path.endsWith('.html') && path !== '/index.html') return Response.redirect(new URL('/', url), 307);
  if (/^\/api\/(places|expenses)\b/.test(path) && !['GET', 'HEAD'].includes(request.method)) {
    return Response.json({ error: '여행이 끝나서 더는 고칠 수 없어요.' }, { status: 403 });
  }
  // Hand the request on, as @vercel/functions next() does; returning nothing left API calls empty under vercel dev.
  return new Response(null, { headers: { 'x-middleware-next': '1' } });
}

function decoded(path) {
  try { return decodeURIComponent(path); } catch { return path; } // malformed escapes match no file anyway
}
