import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import handler, { parseNote, parseBestDay } from './api/recap.js';
import middleware from './middleware.js';
import { MEMBERS } from './members.js';
import { BOWLS, BUSIEST, COVER, CREW, DAYS, FILM, FINALE, FIVE, FRONTED, HOURS, PAYMENTS, POSTER, RECEIPT, SPENT, TOTAL, WHEEL } from './recap-data.js';

const by = MEMBERS[0];
assert.deepEqual(parseNote({ by, msg: ' 또 가자 ', extra: 1 }), { by, msg: '또 가자' });
assert.ok(parseNote({ by, msg: '가'.repeat(140) }));
for (const bad of [null, {}, { by }, { by, msg: '  ' }, { by, msg: '가'.repeat(141) }, { by, msg: { a: 1 } }, { by: '여행자', msg: '안녕' }]) assert.equal(parseNote(bad), null);
assert.deepEqual(parseBestDay({ by, day: 9 }), { by, day: 9 });
assert.deepEqual(parseBestDay({ by, day: null }), { by, day: null }, 'null takes the vote back');
for (const bad of [null, { by }, { by, day: 4 }, { by, day: 13 }, { by, day: '9' }, { by, day: 9.5 }, { by: '여행자', day: 9 }]) assert.equal(parseBestDay(bad), null);

// handler against an in-memory Redis REST endpoint
process.env.UPSTASH_REDIS_REST_URL = 'https://redis.test';
process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
const store = {};
const run = ([cmd, key, field, value]) => {
  store[key] ??= {};
  if (cmd === 'hset') { store[key][field] = value; return 1; }
  if (cmd === 'hdel') return Number(delete store[key][field]);
  if (cmd === 'hgetall') return Object.entries(store[key]).flat();
  throw new Error('unexpected redis command ' + cmd);
};
globalThis.fetch = async (_, init) => {
  const body = JSON.parse(init.body);
  return Response.json(Array.isArray(body[0]) ? body.map((c) => ({ result: run(c) })) : { result: run(body) });
};
async function call(method, query, body) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(d) { this.data = d; return this; }, end() { return this; } };
  await handler({ method, query, body }, res);
  return res;
}
assert.deepEqual((await call('GET', {})).data, { notes: {}, votes: {} });
assert.equal((await call('PUT', { kind: 'note' }, { by, msg: '최고' })).code, 200);
assert.equal((await call('PUT', { kind: 'vote' }, { by, day: 9 })).code, 200);
const saved = (await call('GET', {})).data;
assert.equal(saved.notes[by].msg, '최고');
assert.equal(Number(saved.votes[by]), 9);
await call('PUT', { kind: 'vote' }, { by, day: null });
assert.deepEqual((await call('GET', {})).data.votes, {});
assert.equal((await call('PUT', { kind: 'note' }, { by, msg: '' })).code, 400);
assert.equal((await call('PUT', {}, {})).code, 405);
assert.equal((await call('DELETE', {})).code, 405);

// the finished trip: only the recap and what it loads is served
console.log = () => {};
const visit = (path, method = 'GET') => middleware(new Request('https://trip.test' + path, { method }));
for (const path of ['/settle.html', '/settle.htm%6c', '/' + encodeURIComponent('도쿄·후지·요코하마 동선 지도.html'), '/settle-calc.js', '/crew.jpg', '/package.json',
  '/api/expenses', '/api/%65xpenses', '/api/places?voter=x', '/api/config', '/api/rate', '/api/recap/x', '/nothing', '/%zz', '/_vercel%2f..%2fsettle.html']) {
  assert.equal(visit(path).status, 307, path);
  assert.equal(visit(path).headers.get('location'), 'https://trip.test/');
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.equal(visit(path, method).status, 403, method + ' ' + path);
}
const used = [COVER, FINALE, POSTER, FILM, ...BOWLS, ...CREW.map((p) => p.photo), ...DAYS.flatMap((d) => d.photos.map((p) => p.src))].filter(Boolean);
for (const path of ['', 'index.html', 'styles.css', 'recap.css', 'recap.js', 'recap-data.js', 'recap-band.js', 'members.js', 'fav-0.png', 'api/recap', '_vercel/insights/script.js', ...used]) {
  assert.equal(visit('/' + path).headers.get('x-middleware-next'), '1', path);
}
assert.equal(visit('/api/recap?kind=note', 'PUT').headers.get('x-middleware-next'), '1', 'the guestbook still writes');

// album figures quoted in the slides
assert.equal(TOTAL, 2963);
assert.equal(HOURS.reduce((a, b) => a + b, 0), TOTAL);
assert.equal(BUSIEST, 14);
for (const p of CREW) assert.equal(p.daily.reduce((a, b) => a + b, 0), p.total, p.name);
assert.deepEqual(CREW.map((p) => p.total), CREW.map((p) => p.total).sort((a, b) => b - a), 'most uploads first');
assert.ok(RECEIPT[0][1] > RECEIPT[1][1], '편의점이 야키니쿠를 이겼어');
assert.ok(RECEIPT.reduce((sum, [, yen]) => sum + yen, 0) < SPENT && Math.abs(FRONTED / SPENT - 0.5) < 0.05 && PAYMENTS === 47);
assert.equal(WHEEL.reduce((sum, p) => sum + p.hits, 0), 6, 'one name per spin');
assert.ok(WHEEL.every((p) => p.photo) && WHEEL[4].short === '지원' && WHEEL[4].hits === 0, 'the spin in recap.js slips past the fifth wedge');
const slides = readFileSync('recap.js', 'utf8').match(/^  \{ bg: /gm).length;
assert.match(readFileSync('recap.js', 'utf8'), new RegExp('const LAST = ' + (slides - 1) + ';'), 'LAST matches the slides');
assert.deepEqual(FIVE.map((p) => p.name), MEMBERS);
for (const src of used) assert.ok(existsSync(src), src);
const page = readFileSync('index.html', 'utf8');
assert.match(page, /<div id="recap"><\/div>\n<div class="wrap" inert>/);
assert.match(page, /<script type="module" src="recap\.js"><\/script>\s*$/);
console.info('recap ok');
