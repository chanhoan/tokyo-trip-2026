import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync('index.html', 'utf8');
assert.equal(html, readFileSync('도쿄·후지·요코하마 동선 지도.html', 'utf8'));
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
const day = { d: 9, items: [['오전', '체크아웃'], ['오후', '체크인']] };
const context = vm.createContext({
  shared: [{ id: 'place', day: 9, time: '13:00', at: 1 }], timelineOrders: {},
  placesLoaded: true, loadFailed: false, orderSaving: false, orderVersion: 0,
  current: 9, byDay: () => day, renderTimeline() {}, console: { error() {} },
  detail: { querySelectorAll: () => [] }, alert: () => { context.alerted = true; }
});
vm.runInContext(html.slice(html.indexOf('  var SLOT ='), html.indexOf('  function mapsUrl(')), context);
vm.runInContext(html.slice(html.indexOf('  async function moveFixedItem('), html.indexOf('  setInterval(function ()')), context);
const ids = () => Array.from(context.timelineRows(day), r => r.id);
assert.deepEqual(ids(), ['fixed:9:체크아웃', 'place', 'fixed:9:체크인']);
let requests = 0;
context.fetch = async (url, options) => {
  requests++;
  assert.equal(options.method, 'PUT');
  assert.deepEqual(JSON.parse(options.body), { day: 9, ids: ['place', 'fixed:9:체크아웃', 'fixed:9:체크인'] });
  return { ok: true };
};
await context.moveFixedItem({ dataset: { id: 'fixed:9:체크아웃', step: '1' } });
assert.deepEqual(ids(), ['place', 'fixed:9:체크아웃', 'fixed:9:체크인']);
assert.equal(context.orderSaving, false);
context.fetch = async () => { requests++; return { ok: false, status: 500 }; };
await context.moveFixedItem({ dataset: { id: 'fixed:9:체크아웃', step: '1' } });
assert.deepEqual(ids(), ['place', 'fixed:9:체크아웃', 'fixed:9:체크인'], 'failed save keeps previous order');
assert.equal(context.alerted, true);
await context.moveFixedItem({ dataset: { id: 'fixed:9:체크인', step: '1' } });
assert.equal(requests, 2, 'cannot move past last row');
context.orderSaving = true;
await context.moveFixedItem({ dataset: { id: 'fixed:9:체크아웃', step: '1' } });
assert.equal(requests, 2, 'cannot overlap saves');
context.shared = [{ id: 'new', day: 9, time: '08:00', at: 2 }];
assert.deepEqual(ids(), ['new', 'fixed:9:체크아웃', 'fixed:9:체크인'], 'deleted rows disappear; a new 08:00 place slots in before 오전 despite manual order');
context.shared = [{ id: 'lunch', day: 9, time: '13:00', at: 3 }, { id: 'late', day: 9, time: '21:00', at: 4 }];
assert.deepEqual(ids(), ['fixed:9:체크아웃', 'lunch', 'fixed:9:체크인', 'late'], 'new places land between fixed rows by time on a manually ordered day');
context.timelineOrders = {};
assert.deepEqual(ids(), ['fixed:9:체크아웃', 'lunch', 'fixed:9:체크인', 'late'], 'days without manual order remain chronological');
console.log('timeline reorder ok');
const voting = vm.createContext({
  member: '이영석', loadedVoteBy: '이영석', loadFailed: false, esc: String, voteSaving: false,
  MEMBERS: ['이영석', '정찬환'], fallbackVoter: '', votePrompt: null,
  currentVoter() { return voting.member || voting.fallbackVoter; },
});
vm.runInContext(html.slice(html.indexOf('  function voteButtons('), html.indexOf('  function renderTimeline(')), voting);
const place = { id: 'lunch', name: '점심', votes: { like: 4, dislike: 1, mine: 'like' } };
assert.match(voting.voteButtons(place), /aria-pressed="true"><svg[^]*<span class="count">4</);
assert.match(voting.voteButtons(place), /data-vote="dislike"[^>]*aria-pressed="false"><svg[^]*<span class="count">1</);
assert.match(voting.voteButtons({ id: 'old', name: '예전 일정' }), /<span class="count"><\/span>/, 'zero hides the count');
voting.member = '정찬환';
assert.doesNotMatch(voting.voteButtons(place), /aria-pressed="true"/, 'switching names hides the previous choice while loading');
voting.member = '';
assert.doesNotMatch(voting.voteButtons(place), / disabled/, 'the reaction is clickable before choosing a name');
voting.votePrompt = { id: place.id, choice: 'like' };
assert.match(voting.voteDetails(place), /data-voter="이영석"/, 'the active row offers its own name choices');
assert.equal(voting.voteDetails({ id: 'another' }), '', 'other rows stay closed');
voting.votePrompt = null;
Object.assign(voting, {
  member: '정찬환', loadedVoteBy: '정찬환', voteSaving: false, loadRequest: 0,
  shared: [{ ...place, votes: { like: 4, dislike: 1, mine: null } }],
  document: { getElementById: () => ({}) }, renderTimeline() {}, load() {},
  console: { error() {} }, alert: () => { voting.alerted = true; },
});
vm.runInContext(html.slice(html.indexOf('  async function castVote('), html.indexOf("  detail.addEventListener('click'", html.indexOf('  async function castVote('))), voting);
for (const [button, expectedVote, summary] of [
  ['like', 'like', { like: 5, dislike: 1, mine: 'like' }],
  ['dislike', 'dislike', { like: 4, dislike: 2, mine: 'dislike' }],
  ['dislike', null, { like: 4, dislike: 1, mine: null }],
]) {
  voting.fetch = async (url, options) => {
    assert.equal(url, '/api/places?vote=1');
    assert.equal(options.method, 'PATCH');
    assert.deepEqual(JSON.parse(options.body), { id: place.id, by: '정찬환', vote: expectedVote });
    return { ok: true, json: async () => summary };
  };
  await voting.castVote(place.id, button);
  assert.deepEqual(voting.shared[0].votes, summary);
  assert.equal(voting.voteSaving, false);
}
voting.fetch = async () => ({ ok: false, status: 500 });
await voting.castVote(place.id, 'like');
assert.deepEqual(voting.shared[0].votes, { like: 4, dislike: 1, mine: null });
assert.equal(voting.alerted, true);
voting.member = '이영석';
voting.fetchPlaces = async by => {
  assert.equal(by, '이영석');
  return { places: [place] };
};
voting.fetch = async (_, options) => {
  assert.deepEqual(JSON.parse(options.body), { id: place.id, by: '이영석', vote: null }, 'changing names reads any existing vote for the new name');
  return { ok: true, json: async () => ({ like: 3, dislike: 1, mine: null }) };
};
await voting.castVote(place.id, 'like');
assert.equal(voting.loadedVoteBy, '이영석');
console.log('vote counts, choice switching, cancellation and failure ok');
const stayContext = vm.createContext({ esc: value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;') });
vm.runInContext(html.slice(html.indexOf('  function mapsUrl('), html.indexOf('  function renderTimeline(')), stayContext);
vm.runInContext(html.slice(html.indexOf('  function routeLink('), html.indexOf("  document.querySelectorAll('tr[data-stay]')")), stayContext);
const stay = { url: 'https://www.airbnb.co.kr/rooms/123', address: '' };
assert.match(stayContext.routeLink(stay), /주소 확인 중/);
assert.match(stayContext.detailLink(stay), /href="https:\/\/www.airbnb.co.kr\/rooms\/123"[^>]*>상세 안내/);
const route = stayContext.routeLink({ ...stay, address: '東京都 台東区 1-2-3' });
assert.ok(route.includes(encodeURIComponent('東京都 台東区 1-2-3')));
assert.match(route, /https:\/\/www.google.com\/maps\/dir\//);
console.log('stay details and directions ok');
// 계획의 장소: 정보(Google Maps place page) and 길찾기(transit directions) are separate buttons, not one name link
const added = { name: '이치란 & 라멘', placeId: 'ChIJ_abc' };
assert.equal(stayContext.placeUrl(added), 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('이치란 & 라멘') + '&query_place_id=ChIJ_abc');
assert.equal(stayContext.placeUrl({ name: '江の島' }), 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('江の島'), 'no place id: a plain search');
const buttons = stayContext.mapButtons(added, added.name);
const hrefs = [...buttons.matchAll(/href="([^"]+)"/g)].map(m => m[1].replaceAll('&amp;', '&'));
assert.deepEqual(hrefs, [stayContext.placeUrl(added), stayContext.mapsUrl(added)], '정보 first, then 길찾기');
assert.match(buttons, /aria-label="이치란 &amp; 라멘 정보 보기">정보</);
assert.match(buttons, /aria-label="이치란 &amp; 라멘 길찾기">길찾기</);
assert.equal((buttons.match(/target="_blank" rel="noopener"/g) || []).length, 2);
const item = ['오후', '에노시마, 요코하마 관광: 아카렌가 창고', '', [['에노시마', '江の島'], ['아카렌가 창고', '横浜赤レンガ倉庫']]];
assert.equal(stayContext.itemText(item), '<strong class="place">에노시마</strong>, 요코하마 관광: <strong class="place">아카렌가 창고</strong>', 'names in the text are no longer links');
const rowsHtml = stayContext.itemMaps(item);
assert.equal((rowsHtml.match(/class="map-row"/g) || []).length, 2, 'one 정보 · 길찾기 line per place');
assert.ok(rowsHtml.includes(encodeURIComponent('横浜赤レンガ倉庫')));
assert.equal(stayContext.itemMaps(['오전', '숙소 체크아웃']), '', 'rows without places get no buttons');
assert.ok(!/<a href="' \+ mapsUrl\(p\)/.test(html) && html.includes("mapButtons(p, p.name)"), 'added places use the two buttons');
console.log('place info and directions split ok');

// 영업시간: status now, the day's hours and break, the plan warning, and loading through Google with a device cache
const store = new Map();
const hoursCtx = vm.createContext({
  esc: value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
  console: { error() {} }, Date, JSON, Promise,
  localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  renderTimeline() { hoursCtx.renders = (hoursCtx.renders || 0) + 1; },
});
vm.runInContext(html.slice(html.indexOf('  // ── 영업시간:'), html.indexOf('  function voteButtons(')), hoursCtx);
const plain = x => JSON.parse(JSON.stringify(x)); // arrays made inside the vm context have another prototype
const at = (day, h, m = 0) => day * 1440 + h * 60 + m; // 0 = Sunday, as Google counts
const pt = (day, hour, minute = 0) => ({ day, hour, minute });
const ramen = { offset: 540, status: 'OPERATIONAL', periods: [
  { open: pt(3, 11), close: pt(3, 15) }, { open: pt(3, 17), close: pt(3, 22) }, // 수: lunch, break, dinner
  { open: pt(5, 11), close: pt(6, 2) },                                       // 금: past midnight
  { open: pt(6, 22), close: pt(0, 3) },                                       // 토 night into 일 (wraps the week)
] };                                                                          // 목 and others: 휴무
const label = t => hoursCtx.hoursAt(ramen, t);
assert.deepEqual({ ...label(at(3, 12)) }, { state: 'open', label: '영업 중 · 15:00 마감' });
assert.deepEqual({ ...label(at(3, 14, 30)) }, { state: 'soon', label: '곧 마감 · 15:00 마감' }, 'within the hour of closing');
assert.deepEqual({ ...label(at(3, 15, 30)) }, { state: 'break', label: '브레이크 타임 · 17:00 재개' });
assert.deepEqual({ ...label(at(3, 10)) }, { state: 'before', label: '영업 전 · 11:00 오픈' });
assert.deepEqual({ ...label(at(3, 22, 30)) }, { state: 'after', label: '영업 종료 · 금 11:00 오픈' });
assert.deepEqual({ ...label(at(4, 12)) }, { state: 'off', label: '휴무 · 금 11:00 오픈' });
assert.deepEqual({ ...label(at(6, 0, 30)) }, { state: 'open', label: '영업 중 · 02:00 마감' }, "Friday's opening still runs after midnight");
assert.deepEqual({ ...label(at(6, 3)) }, { state: 'before', label: '영업 전 · 22:00 오픈' }, 'after a past-midnight close, the day has not opened yet');
assert.deepEqual({ ...label(at(0, 1)) }, { state: 'open', label: '영업 중 · 03:00 마감' }, 'Saturday night runs into Sunday across the week boundary');
assert.deepEqual({ ...label(at(2, 12)) }, { state: 'off', label: '휴무 · 수 11:00 오픈' });
assert.deepEqual(plain(hoursCtx.openHoursOn(ramen, 3)), { text: '11:00–15:00 · 17:00–22:00', breaks: ['15:00–17:00'] });
assert.deepEqual(plain(hoursCtx.openHoursOn(ramen, 5)), { text: '11:00–02:00', breaks: [] });
assert.deepEqual(plain(hoursCtx.openHoursOn(ramen, 4)), { text: '휴무', breaks: [] });
const allDay = { periods: [{ open: pt(0, 0) }] };
assert.deepEqual({ ...hoursCtx.hoursAt(allDay, at(2, 3)) }, { state: 'open', label: '24시간 영업' });
assert.equal(hoursCtx.openHoursOn(allDay, 2).text, '24시간 영업');
assert.deepEqual({ ...hoursCtx.hoursAt({ periods: [], status: 'CLOSED_PERMANENTLY' }, 0) }, { state: 'closed', label: '폐업' });
assert.deepEqual({ ...hoursCtx.hoursAt({ periods: ramen.periods, status: 'CLOSED_TEMPORARILY' }, at(3, 12)) }, { state: 'closed', label: '임시 휴업' });
assert.equal(hoursCtx.hoursAt({ periods: [] }, 0), null, 'no hours from Google: no line');
assert.equal(hoursCtx.weekMinute(Date.UTC(2026, 11, 9, 3, 0), 540), at(3, 12), '12/9 03:00 UTC is Wednesday noon in Tokyo');
assert.equal(hoursCtx.weekMinute(Date.UTC(2026, 11, 9, 3, 0), undefined), at(3, 12), 'no offset from Google: Tokyo');

const wedNoon = Date.UTC(2026, 11, 9, 3, 0);
hoursCtx.hoursData['ChIJ_ramen'] = ramen;
const shown = h => h.replace(/<[^>]+>/g, ''); // the text a reader sees
const line = hoursCtx.hoursLine({ placeId: 'ChIJ_ramen', time: '16:00' }, 9, wedNoon);
assert.match(line, /data-state="open"/);
assert.match(line, /지금 영업 중 · 15:00 마감/);
assert.match(shown(line), /12\/9\(수\) 11:00–15:00 · 17:00–22:00 · 브레이크 15:00–17:00/);
assert.match(line, /<span class="nw">17:00–22:00<\/span>/, 'each range stays whole when the line wraps');
assert.match(line, /계획한 16:00엔 브레이크 타임/, 'the plan lands in the break');
assert.ok(!hoursCtx.hoursLine({ placeId: 'ChIJ_ramen', time: '12:00' }, 9, wedNoon).includes('hours-warn'), 'no warning when the plan is inside the hours');
assert.match(shown(hoursCtx.hoursLine({ placeId: 'ChIJ_ramen', time: '12:00' }, 10, wedNoon)), /12\/10\(목\) 휴무.*계획한 12:00엔 휴무/s, 'a plan on a day off');
assert.equal(hoursCtx.hoursLine({ time: '12:00' }, 9, wedNoon), '', 'typed-in places have no place id');
assert.equal(hoursCtx.hoursLine({ placeId: 'ChIJ_unknown', time: '12:00' }, 9, wedNoon), '', 'still loading');
hoursCtx.hoursData['ChIJ_gone'] = { periods: [], status: 'CLOSED_PERMANENTLY', offset: 540 };
const gone = hoursCtx.hoursLine({ placeId: 'ChIJ_gone', time: '12:00' }, 9, wedNoon);
assert.match(gone, /지금 폐업/);
assert.ok(!gone.includes('hours-day') && !gone.includes('hours-warn'), 'a closed business shows only that');

// loading: one Google lookup per place, cached on the device; a failure leaves the place without a line
const fetched = [];
hoursCtx.loadMaps = () => Promise.resolve(true);
hoursCtx.google = { maps: { importLibrary: async name => {
  assert.equal(name, 'places');
  return { Place: class {
    constructor({ id }) { this.id = id; }
    async fetchFields({ fields }) {
      fetched.push([this.id, fields]);
      if (this.id === 'ChIJ_fail') throw new Error('quota');
      if (this.id === 'ChIJ_park') return; // no opening hours at all
      this.regularOpeningHours = { periods: ramen.periods.map(p => ({ open: { ...p.open, extra: 1 }, close: p.close && { ...p.close } })) };
      this.utcOffsetMinutes = 540;
      this.businessStatus = 'OPERATIONAL';
    }
  } };
} } };
store.set('hours:ChIJ_cached', JSON.stringify({ at: Date.now(), hours: allDay }));
store.set('hours:ChIJ_stale', JSON.stringify({ at: Date.now() - 7 * 3600000, hours: allDay }));
hoursCtx.renders = 0;
hoursCtx.requestHours(['ChIJ_new', 'ChIJ_cached', 'ChIJ_stale', 'ChIJ_fail', 'ChIJ_park', '', 'ChIJ_new']);
hoursCtx.requestHours(['ChIJ_new']); // already on its way: no second lookup
await new Promise(r => setTimeout(r, 20));
assert.deepEqual(fetched.map(f => f[0]).sort(), ['ChIJ_fail', 'ChIJ_new', 'ChIJ_park', 'ChIJ_stale'], 'cached and duplicate ids are not looked up');
assert.deepEqual(plain(fetched[0][1]), ['regularOpeningHours', 'utcOffsetMinutes', 'businessStatus']);
assert.deepEqual(JSON.parse(JSON.stringify(hoursCtx.hoursData['ChIJ_new'])), { periods: ramen.periods.map(p => ({ open: { ...p.open }, close: { ...p.close } })), offset: 540, status: 'OPERATIONAL' }, 'only day/hour/minute are kept');
assert.deepEqual(JSON.parse(JSON.stringify(hoursCtx.hoursData['ChIJ_cached'])), allDay, 'fresh cache used');
assert.equal(hoursCtx.hoursData['ChIJ_fail'], null);
assert.equal(hoursCtx.hoursData['ChIJ_park'], null, 'a place without hours is remembered as none');
assert.equal(JSON.parse(store.get('hours:ChIJ_new')).hours.offset, 540, 'saved for the next visit');
assert.equal(hoursCtx.renders, 1, 'one re-render once the batch is in');
hoursCtx.requestHours(['ChIJ_new', 'ChIJ_fail']);
await new Promise(r => setTimeout(r, 5));
assert.equal(fetched.length, 4, 'known places are not asked again, even after a failure');
// no key configured: no lookups, no lines
const noKey = vm.createContext({ ...hoursCtx, loadMaps: () => Promise.resolve(false), renderTimeline() {}, console: { error() {} } });
vm.runInContext(html.slice(html.indexOf('  // ── 영업시간:'), html.indexOf('  function voteButtons(')), noKey);
noKey.loadMaps = () => Promise.resolve(false);
noKey.requestHours(['ChIJ_x']);
await new Promise(r => setTimeout(r, 5));
assert.equal(noKey.hoursData['ChIJ_x'], null);
assert.ok(html.includes('requestHours(rows.filter(function (r) { return r.place; })'), 'the timeline asks for the hours of the places it shows');
// every function in the page script shares one scope: a second declaration silently replaces the first (dayHours did once)
const declared = [...html.matchAll(/^\s*function (\w+)\(/gm)].map(m => m[1]);
assert.deepEqual(declared.filter((n, i) => declared.indexOf(n) !== i), [], 'no function name is declared twice in index.html');
console.log('opening hours ok');
// 여행 완료 stamps: where the page opens, and the shared toggle
const doneContext = vm.createContext({
  DAYS: [5, 6, 7].map(d => ({ d })), doneDays: [], current: 5, orderVersion: 0, placesLoaded: true, loadFailed: false,
  ov: { querySelectorAll: () => [] }, document: { getElementById: () => null }, console: { error() {} },
  alert: () => { doneContext.alerted = true; }
});
doneContext.byDay = d => doneContext.DAYS.find(x => x.d === d);
doneContext.currentVoter = () => '찬환';
vm.runInContext(html.slice(html.indexOf('  function firstOpenDay('), html.indexOf('  setInterval(function ()')), doneContext);
assert.equal(doneContext.firstOpenDay(5), 5, 'nothing stamped: opens on today');
doneContext.doneDays = [5, 6];
assert.equal(doneContext.firstOpenDay(5), 7, 'opens on the first day without a stamp');
doneContext.doneDays = [6];
assert.equal(doneContext.firstOpenDay(5), 5, 'a stamp on a later day does not move the start');
doneContext.doneDays = [5];
assert.equal(doneContext.firstOpenDay(6), 6, 'days before today are not revisited');
doneContext.doneDays = [5, 6, 7];
assert.equal(doneContext.firstOpenDay(6), 6, 'every remaining day stamped: stays on today');
doneContext.doneDays = [];
let sent;
doneContext.fetch = async (url, options) => { assert.equal(options.method, 'PATCH'); sent = JSON.parse(options.body); return { ok: true }; };
await doneContext.toggleDone();
assert.deepEqual(sent, { day: 5, done: true, by: '찬환' });
assert.deepEqual(Array.from(doneContext.doneDays), [5]);
assert.notEqual(doneContext.orderVersion, 0, 'a poll that started before the save cannot overwrite the new stamp');
await doneContext.toggleDone();
assert.deepEqual(sent, { day: 5, done: false, by: '찬환' }, 'pressing again takes the stamp back');
assert.deepEqual(Array.from(doneContext.doneDays), []);
doneContext.fetch = async () => ({ ok: false, status: 500 });
await doneContext.toggleDone();
assert.deepEqual(Array.from(doneContext.doneDays), [], 'failed save keeps the previous stamps');
assert.equal(doneContext.alerted, true);
let warned = false;
doneContext.alerted = false;
doneContext.document = { getElementById: id => (id === 'terror-dialog' ? { showModal() { warned = true; } } : null) };
doneContext.fetch = async () => ({ ok: false, status: 403 });
await doneContext.toggleDone();
assert.equal(warned, true, 'an early stamp opens the easter egg popup');
assert.equal(doneContext.alerted, false, 'instead of the save error');
assert.deepEqual(Array.from(doneContext.doneDays), [], 'and stamps nothing');
console.log('done stamps ok');
// 참가자 picture: the file the dialog points at has to ship with the page
const crewSrc = html.match(/<dialog id="crew-dialog"[\s\S]*?<img src="([^"]+)"/)?.[1];
assert.ok(crewSrc && existsSync(crewSrc), 'crew picture is in the repo under the name the page uses');
console.log('crew picture ok');
// Header badge: days left before the trip, the trip day during it, nothing once it is over
const badgeContext = vm.createContext({ DAYS: Array.from({ length: 8 }, (_, i) => ({ d: 5 + i })) });
vm.runInContext(html.slice(html.indexOf('  function tripBadge('), html.indexOf('  function setNowTime(')), badgeContext);
const badge = (month, day, year = '2026') => badgeContext.tripBadge({ year, month, day }); // same zero-padded strings tokyoNow() gives
assert.equal(badge('11', '24'), 'D-11');
assert.equal(badge('10', '31'), 'D-35', 'counts across a month end');
assert.equal(badge('12', '04'), 'D-1');
assert.equal(badge('12', '05'), '1일차', 'departure day is day 1, not D-0');
assert.equal(badge('12', '07'), '3일차');
assert.equal(badge('12', '12'), '8일차');
assert.equal(badge('12', '13'), '', 'hidden once the trip is over');
assert.equal(badge('01', '02', '2027'), '');
console.log('trip badge ok');
// Weather: where the group is by the hour, and reading Open-Meteo's reply
const wx = vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  var SPOTS = '), html.indexOf('  function loadWeather(')), wx);
assert.equal(wx.spotAt(7, 11), 'tokyo');
assert.equal(wx.spotAt(7, 12), 'fuji', 'after the 11:32 arrival at 신후지');
assert.equal(wx.spotAt(8, 14), 'fuji');
assert.equal(wx.spotAt(8, 15), 'tokyo', 'back on the 15:18 arrival');
assert.equal(wx.spotAt(11, 17), 'kawagoe');
assert.equal(wx.spotAt(11, 18), 'tokyo');
assert.equal(wx.spotAt(5, 14), null, 'not landed yet (15:15 arrival)');
assert.equal(wx.spotAt(12, 16), null, 'flown out (15:05 departure)');
assert.equal(wx.daySpot(5), 'tokyo', 'arrival day falls back to its first area');
assert.equal(wx.daySpot(8), 'fuji', 'a day in two areas shows the one at noon');
assert.equal(wx.daySpot(10), 'yokohama');
for (let d = 5; d <= 12; d++) for (const [hour, spot] of wx.ROUTE[d]) {
  assert.ok(Number.isInteger(hour) && hour >= 0 && hour < 24 && (spot === null || spot in wx.SPOTS), `route of 12/${d} names a known area`);
}
assert.equal(wx.forecastFrom(5), '11/20', 'a 16-day forecast reaches a date 15 days ahead');
assert.equal(wx.forecastFrom(12), '11/27');
const reply = {
  daily: { time: ['2026-12-07', '2026-12-08'], weather_code: [3, 61], temperature_2m_min: [4.6, null], temperature_2m_max: [12.4, null] },
  hourly: { time: ['2026-12-07T11:00', '2026-12-07T12:00', '2026-12-07T13:00'], weather_code: [0, 61, 2], temperature_2m: [3.6, 11.5, null], precipitation_probability: [10, null, 5], is_day: [1, 1, 0] }
};
const indexed = wx.indexForecast(reply);
assert.deepEqual({ ...indexed.daily['2026-12-07'] }, { code: 3, min: 5, max: 12 });
assert.equal(indexed.daily['2026-12-08'], undefined, 'a day without temperatures is treated as no forecast, not as 0 degrees');
assert.deepEqual({ ...indexed.hourly['2026-12-07T11:00'] }, { code: 0, temp: 4, rain: 10, day: true });
assert.equal(indexed.hourly['2026-12-07T13:00'], undefined);
// 12/7: Tokyo's 11:00, then Fuji's 12:00; hours with no forecast are left out
const hours = Array.from(wx.dayHours(7, { tokyo: indexed, fuji: indexed }), (r) => `${r.hour}@${r.spot}:${r.temp}:${r.rain}`);
assert.deepEqual(hours, ['11@tokyo:4:10', '12@fuji:12:null']);
assert.deepEqual(Array.from(wx.dayHours(7, { tokyo: indexed }), (r) => r.hour), [11], 'an area without a forecast leaves its hours out');
assert.deepEqual(Array.from(wx.wxLook(0)), ['☀️', '맑음']);
assert.equal(wx.wxLook(2)[1], '구름조금');
assert.deepEqual(Array.from(wx.wxLook(0, false)), ['🌙', '맑음'], 'no sun at night');
assert.deepEqual(Array.from(wx.wxLook(3)), ['☁️', '흐림']);
assert.equal(wx.wxLook(45)[1], '안개');
assert.equal(wx.wxLook(53)[1], '이슬비');
assert.equal(wx.wxLook(63)[1], '비');
assert.equal(wx.wxLook(81)[1], '비');
assert.equal(wx.wxLook(73)[1], '눈');
assert.equal(wx.wxLook(86)[1], '눈');
assert.equal(wx.wxLook(96)[1], '뇌우');
// The reply goes into innerHTML, so only numbers may come out of it: markup or text from the weather service must never reach the page.
const hostile = wx.indexForecast({
  daily: { time: ['2026-12-07', '2026-12-08'], weather_code: [3, 3], temperature_2m_min: ['<b>4</b>', 4], temperature_2m_max: [12, 12] },
  hourly: { time: ['2026-12-07T11:00', '2026-12-07T12:00'], weather_code: [0, 0], temperature_2m: [4, '<img src=x onerror=alert(1)>'], precipitation_probability: ['<img src=x onerror=alert(1)>', 10], is_day: [1, 1] }
});
assert.equal(hostile.daily['2026-12-07'], undefined, 'a non-numeric temperature drops the day');
assert.deepEqual({ ...hostile.daily['2026-12-08'] }, { code: 3, min: 4, max: 12 });
assert.equal(hostile.hourly['2026-12-07T11:00'].rain, null, 'a non-numeric chance of rain is shown as nothing');
assert.equal(hostile.hourly['2026-12-07T12:00'], undefined, 'a non-numeric temperature drops the hour');
assert.equal(wx.indexForecast(reply).hourly['2026-12-07T11:00'].rain, 10);
// Timeline rows: each row reads the forecast of its own hour, in the area the group is in then
vm.runInContext(html.slice(html.indexOf('  var SLOT ='), html.indexOf('  function mapsUrl(')), wx);
const both = { tokyo: indexed, fuji: indexed };
assert.equal(wx.rowForecast(7, '10:40', both).spot, 'tokyo', 'nearest hour: 11시 is still Tokyo');
assert.equal(wx.rowForecast(7, '11:32', both).spot, 'fuji', '11:32 신후지 도착 reads the 12시 forecast in Fuji');
assert.equal(wx.rowForecast(7, '이동', both), null, 'a row without a time of its own gets no weather');
assert.equal(wx.rowForecast(5, '12:40', both), null, 'not landed yet');
const late = wx.indexForecast({ daily: { time: [], weather_code: [], temperature_2m_min: [], temperature_2m_max: [] },
  hourly: { time: ['2026-12-07T14:00', '2026-12-07T23:00'], weather_code: [2, 0], temperature_2m: [12, 7], precipitation_probability: [30, 5], is_day: [1, 0] } });
assert.equal(wx.rowForecast(7, '오후', { fuji: late }).hour, 14, 'labels like 오후 use their slot hour');
assert.equal(wx.rowForecast(7, '23:50', { fuji: late }).hour, 23, 'a late row stays on its own day');
console.log('weather ok');
// Theme button: flips what is shown; choosing what the system already uses goes back to following the system
const themeContext = vm.createContext({});
vm.runInContext(html.slice(html.indexOf('  function nextTheme('), html.indexOf('  function renderTheme(')), themeContext);
assert.equal(themeContext.nextTheme(false, false), 'dark', 'light system, light shown');
assert.equal(themeContext.nextTheme(true, false), '', 'light system, dark shown: back to following the system');
assert.equal(themeContext.nextTheme(true, true), 'light', 'dark system, dark shown');
assert.equal(themeContext.nextTheme(false, true), '', 'dark system, light shown: back to following the system');
// Both pages apply the stored choice in <head>, before anything is painted, with the very same snippet
const early = html.match(/<script>\(function \(\) \{ try \{ var t = localStorage\.getItem\('theme'\)[^\n]*<\/script>/)?.[0];
assert.ok(early, 'index.html applies the stored theme in <head>');
assert.ok(html.indexOf(early) < html.indexOf('<div class="wrap">'), 'before the body content');
assert.ok(readFileSync('settle.html', 'utf8').includes(early), 'settle.html applies it the same way');
console.log('theme ok');
