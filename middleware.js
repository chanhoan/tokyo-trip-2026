const OPEN = /^\/(index\.html|styles\.css|members\.js|fav-\d\.png|recap(-band|-data)?\.js|recap\.css|recap-film\.mp4|recap-img\/[\w-]+\.webp|api\/recap|_vercel\/insights\/[\w-]+(\.js)?)?$/;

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
  // The trip is over: only what the recap on / loads is served, everything else (정산 included) leads back to it.
  if (!OPEN.test(decoded(url.pathname))) {
    if (['GET', 'HEAD'].includes(request.method)) return Response.redirect(new URL('/', url), 307);
    return Response.json({ error: '여행이 끝나서 더는 고칠 수 없어요.' }, { status: 403 });
  }
  // Hand the request on, as @vercel/functions next() does; returning nothing left API calls empty under vercel dev.
  return new Response(null, { headers: { 'x-middleware-next': '1' } });
}

function decoded(path) {
  try { return decodeURIComponent(path); } catch { return path; } // malformed escapes match nothing in OPEN
}
