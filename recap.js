// The trip recap that covers the finished trip page (index.html). Slides are drawn from recap-data.js; notes and votes live in /api/recap.
import { Band } from './recap-band.js';
import { ALBUM, BLACK, BOWLS, BUSIEST, COVER, CREW, DAYS, FILM, FINALE, FIVE, FRONTED, HOURS, LIME, PAYMENTS, PINK, POSTER, RECEIPT, SPENT, TOTAL, WHEEL, WHITE } from './recap-data.js';

// places in SLIDES below
const DAYS_SLIDE = 4;
const CREW_SLIDE = 9;
const FILM_SLIDE = 10;
const NOTES_SLIDE = 11;
const LAST = 12;
const STAMPS = [[50, 31, -14], [8, 33, 9], [36, 20, 6], [12, 22, -20], [52, 40, 16], [24, 41, -7], [4, 43, 12], [40, 34, -12]]; // left cqw, top cqh, tilt
const NOTE_COLORS = [LIME, WHITE, '#ffd21f', '#5cc3ff', '#a98bff'];
const CONFETTI = ['#ff5a2b', '#2436ff', WHITE, PINK, '#00c274', BLACK];
const TILTS = [-5, 3, -2, 5, -4, 2];
const TAPE = '2026.12.5 – 12.12   7박 8일   나 다시 돌아갈래 이게 현실일리 없어 여행이 끝났다고? 우리 여행은 끝나지 않아...   ';

const root = document.getElementById('recap');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const count = (n) => Math.round(n).toLocaleString('ko-KR');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const hourName = (h) => (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시';
const letters = (text, wait) => [...text].map((c, i) => `<span class="ch" aria-hidden="true" style="animation-delay:${(wait + i * 0.07).toFixed(2)}s">${c}</span>`).join('');
const point = (r, turn) => (200 + r * Math.sin(turn)).toFixed(1) + ' ' + (200 - r * Math.cos(turn)).toFixed(1);
function wedge(h) {
  if (!HOURS[h]) return '';
  const r = 82 + (HOURS[h] / HOURS[BUSIEST]) * 112, a = ((h + 0.08) / 24) * 2 * Math.PI, b = ((h + 0.92) / 24) * 2 * Math.PI;
  return `M${point(76, a)}L${point(r, a)}L${point(r, b)}L${point(76, b)}Z`;
}

const state = { at: 0, day: 0, who: 0, guess: null, me: null, asking: false, draft: '', notes: {}, votes: {}, sound: false, status: '' };
try { state.me = FIVE.some((p) => p.name === localStorage.getItem('tripMember')) ? localStorage.getItem('tripMember') : null; } catch { /* storage blocked: ask each visit */ }
let band = null, timer, frame, noticeTimer, grab = null, swiped = false;

root.innerHTML = `
  <button type="button" class="r-shade" tabindex="-1" data-act="blocked" aria-label="끝난 여행 페이지"></button>
  <div class="r-card" role="dialog" aria-modal="true" aria-label="도쿄 여행 리캡">
    <div class="r-flood" aria-hidden="true"></div>
    <div class="r-top">
      <div class="r-bars" role="img">${'<span></span>'.repeat(LAST + 1)}</div>
      <button type="button" class="r-sound" data-act="sound" aria-pressed="false" aria-label="배경음"><i></i><i></i><i></i><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/></svg></button>
    </div>
    <div class="r-notice" role="status"></div>
    <div class="r-confetti" aria-hidden="true"></div>
    <div class="r-stage" aria-live="polite"></div>
    <nav class="r-nav" aria-label="리캡 넘기기">
      <button type="button" class="r-back press" data-act="back" aria-label="이전" hidden><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4l-8 8 8 8"/></svg></button>
      <button type="button" class="r-next press" data-act="next"></button>
    </nav>
  </div>`;
const $ = (selector) => root.querySelector(selector);
const card = $('.r-card'), stage = $('.r-stage');

const people = (picked) => `<div class="r-people" role="group" aria-label="이름 고르기">${FIVE.map((p) =>
  `<button type="button" class="press" data-act="me" data-arg="${p.name}" aria-pressed="${p.name === picked}"><img src="${p.photo}" alt="" width="56" height="56">${p.short}</button>`).join('')}</div>`;
const voteCount = (day) => Object.values(state.votes).filter((d) => Number(d) === day).length;

// Each slide: background, ink, next-button label, markup, and what starts once it is on stage.
const SLIDES = [
  { bg: '#ff5a2b', ink: BLACK, next: () => (band ? '시작' : '소리 켜고 시작'), html: () => `<section class="r-cover">
      <h2 aria-label="도쿄 여행 리캡">${letters('도쿄 여행', 0.05)}</h2>
      <div class="r-print r-lift pop"><img src="${COVER}" alt="다섯 명의 단체 셀카에 성원이 합성된 사진"></div>
      <div class="r-tape"><div><span>${TAPE}</span><span aria-hidden="true">${TAPE}</span></div></div>
      <div class="r-word big slam" aria-hidden="true">리캡</div></section>` },
  { bg: '#2436ff', ink: LIME, next: () => '누가 이렇게 찍었어?', html: () => `<section>
      <div class="r-rain" aria-hidden="true">${DAYS.slice(0, 6).map((d, i) => `<img src="${d.photos[i % 2].src}" alt="" style="left:${((i * 37) % 88) - 6}cqw;width:${20 + (i % 3) * 5}cqw;rotate:${TILTS[i]}deg;animation-duration:${5 + (i % 4) * 1.3}s;animation-delay:${-((i * 1.7) % 6)}s">`).join('')}</div>
      <div class="r-total big" aria-hidden="true">${count(TOTAL)}</div>
      <div class="r-label pop"><h2>${count(TOTAL)}개를 남겼어</h2><p>사진 2,908장, 영상 55개. 하루에 370개씩.</p></div></section>`,
    enter: () => climb(1900, (p) => { $('.r-total').textContent = count(TOTAL * p); }) },
  { bg: '#ffd21f', ink: BLACK, next: () => '다음', html: quiz },
  { bg: '#4b1b8f', ink: WHITE, next: () => '하루씩 볼래', html: () => `<section class="r-clock"><h2>제일 바쁜<br>시간은</h2>
      <svg role="img" aria-label="24시간 시계 모양 그래프. 오후 2시에 427개로 가장 길고, 새벽 3시부터 8시까지는 하나도 없다" viewBox="0 0 400 400"><path class="r-hours" fill="${PINK}"/><path class="r-peak" fill="${LIME}"/>
        <path class="r-hand" d="M197 200L200 146L203 200Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="200" cy="200" r="7" fill="#fff"/>
        <g fill="#fff" font-size="13" font-weight="700" text-anchor="middle"><text x="200" y="142">0시</text><text x="255" y="205">6시</text><text x="200" y="266">12시</text><text x="146" y="205">18시</text></g></svg>
      <div><div class="r-hour big" aria-hidden="true"></div><p>그 시간에만 427개. 새벽 3시부터 8시까진 0개</p></div></section>`, enter: sweep },
  { bg: null, ink: BLACK, next: () => '다음', html: dayView },
  { bg: '#10295c', ink: WHITE, next: () => '다음', html: gwangjuView, enter: () => { timer = setTimeout(() => band?.sound('no'), 1500); } },
  { bg: '#00c274', ink: BLACK, next: () => '얼마 썼는데?', html: () => `<section class="r-bowls">
      <h2 aria-label="그리고 면, 면, 면">그리고<br>${['면,', '면,', '면'].map((c, i) => `<span class="ch" style="animation-delay:${0.3 + i * 0.25}s">${c}</span>`).join(' ')}</h2>
      ${['파를 가득 올린 라멘', '숙주와 고기를 쌓은 라멘', '프라이팬에 볶은 야키소바'].map((alt, i) => `<div><img src="${BOWLS[i]}" alt="${alt}"></div>`).join('')}
      <p class="slam">12/7 오후 2:39</p><p class="slam">12/10 오후 1:34</p><p class="slam">12/5 밤 10:24, 야식</p></section>` },
  { bg: '#8fd8ff', ink: BLACK, next: () => '커피는 누가 샀어?', html: () => `<section class="r-money"><h2 class="pop">편의점이<br>야키니쿠를 이겼어</h2><div class="r-slot"></div>
      <div class="r-feed"><article><p>12월 5일부터 12일까지, ${PAYMENTS}번 결제</p><dl>${RECEIPT.map(([what, yen]) => `<div><dt>${what}</dt><dd>¥${count(yen)}</dd></div>`).join('')}</dl>
      <p>우리가 쓴 돈</p><div class="r-sum big" aria-label="¥${count(SPENT)}">¥${count(SPENT)}</div><p>절반은 상범이 먼저 냈어. ¥${count(FRONTED)}</p></article></div></section>`, enter: printReceipt },
  { bg: '#19bfa9', ink: BLACK, next: () => '우리 얘기도 해줘', html: wheelView },
  { bg: WHITE, ink: BLACK, next: () => '영상 보러 가기', html: memberView, enter: countMember },
  { bg: BLACK, ink: WHITE, next: () => '다음', html: () => `<section><div class="r-film" style="position:absolute;inset:0"><div class="r-screen">${FILM
      ? `<video src="${FILM}" poster="${POSTER}" controls playsinline preload="metadata"></video>`
      : `<img src="${POSTER}" alt=""><p>영상 준비 중</p>`}</div><h2>하이라이트 영상</h2></div>
      <div class="r-curtain l" aria-hidden="true"></div><div class="r-curtain r" aria-hidden="true"></div></section>`, enter: watchFilm },
  { bg: PINK, ink: BLACK, next: () => '마지막 장', html: noteView, enter: loadShared },
  { bg: LIME, ink: BLACK, next: () => '처음부터 다시', html: () => {
      const mine = state.votes[state.me];
      const facts = [['남긴 것', count(TOTAL), LIME], ['셔터 본체', CREW[0].short, PINK], ['제일 바쁜 시간', hourName(BUSIEST), '#ffd21f'], mine ? ['내 최고의 날', '12/' + mine, '#5cc3ff'] : ['함께한 날', '8일', '#5cc3ff']];
      return `<section class="r-end"><article class="pop"><img src="${FINALE}" alt="엄지를 든 네 명의 셀카"><dl>${facts.map(([k, v, c], i) => `<div class="pop" style="animation-delay:${0.3 + i * 0.12}s"><dt>${k}</dt><dd class="big" style="color:${c}">${v}</dd></div>`).join('')}</dl></article>
      <h2 aria-label="또 가자">${letters('또 가자', 0.8)}</h2><a class="pill press" href="${ALBUM}" target="_blank" rel="noopener">전체 앨범 열기</a></section>`;
    }, enter: burst },
];

function quiz() {
  if (!state.guess?.shown) {
    const waiting = !!state.guess;
    const order = [2, 0, 3, 1, 4]; // not the ranking order
    return `<section class="r-quiz"><h2>${waiting ? '두구두구 두구두구' : '제일 많이 올린 사람은?'}</h2><div class="r-faces${waiting ? ' drum' : ''}">${order.map((c, i) =>
      `<span style="animation-delay:${-i * 0.7}s"><button type="button" class="press${state.guess?.who === c ? ' picked' : ''}" data-act="guess" data-arg="${c}" style="rotate:${TILTS[i]}deg"><img src="${CREW[c].photo}" alt="" width="104" height="104">${CREW[c].short}</button></span>`).join('')}</div></section>`;
  }
  return `<section class="r-quiz"><h2>${state.guess.who === 0 ? '정답!' : '땡!'} 영석이야</h2><div class="r-ranks">${CREW.slice(0, 5).map((p, i) =>
    `<div style="width:${34 + (p.total / CREW[0].total) * 62}cqw;animation-delay:${(4 - i) * 0.12}s"><span>${p.short}</span><span class="big">${count(p.total)}</span></div>`).join('')}<p class="pop">10개 중 4개는 영석이 올린 거야.</p></div></section>`;
}
function dayView() {
  const d = DAYS[state.day], mine = Number(state.votes[state.me]) === d.day, votes = voteCount(d.day);
  return `<section class="r-day"><div class="r-num big" aria-hidden="true">${d.day}</div><p class="r-dow">12월<br>${d.dow}</p>
    ${d.photos.map((p) => `<img class="deal r-lift" src="${p.src}" alt="${p.alt}">`).join('')}
    <div class="r-day-foot"><div><p>${state.status || (votes ? votes + '표' : '')}</p><h2>${d.title}</h2></div><button type="button" class="pill press" data-act="vote" aria-pressed="${mine}">${mine ? '내 최고의 날' : '이날이 최고'}</button></div>
    ${state.asking ? `<div class="r-ask pop"><p>누구 표야?</p>${people(null)}</div>` : ''}
    <div class="r-chips" role="group" aria-label="날짜 고르기">${DAYS.map((x, i) => `<button type="button" class="press" data-act="day" data-arg="${i}" aria-label="12월 ${x.day}일" aria-pressed="${i === state.day}">${x.day}</button>`).join('')}</div></section>`;
}
const stamp = ([x, y, tilt], late) => `<span class="big slam" style="left:${x}cqw;top:${y}cqh;rotate:${tilt}deg${late ? ';animation-delay:1.5s' : ''}">기각</span>`;
function gwangjuView() {
  const judges = ['찬환', '영석', '지원'].map((short) => CREW.find((p) => p.short === short));
  return `<section class="r-plea"><h2>나도<br>데려가라</h2>
    <article class="pop"><p>12월 5일 12:20 일정 신청</p><div class="big">광주광역시</div><div><img src="${CREW[5].photo}" alt=""><span>성원, 출발 열흘 전에 신청</span></div></article>
    <div class="r-stamps" aria-hidden="true">${stamp(STAMPS[0], true)}</div>
    <div class="r-verdict"><div>${judges.map((p, i) => `<img class="slam" src="${p.photo}" alt="" style="animation-delay:${0.7 + i * 0.25}s">`).join('')}<p>싫어요 3개, 기각<br>찬환, 영석, 지원</p></div>
    <button type="button" class="press" data-act="plead">다시 신청하기</button></div></section>`;
}
function wheelView() {
  return `<section class="r-wheel"><h2 aria-live="polite">오늘은 누가 쏠까</h2>
    <div class="r-disc"><div class="r-turn">${WHEEL.map((p, i) => `<div style="rotate:${i * 72}deg"><img src="${p.photo}" alt="${p.short}"></div>`).join('')}</div>
      <svg aria-hidden="true" viewBox="0 0 40 44"><path d="M4 4h32L20 40z" fill="#fff" stroke="#000" stroke-width="5" stroke-linejoin="round"/></svg>
      <button type="button" class="big press" data-act="spin">돌려</button></div>
    <div class="r-odds"><div class="pop" hidden>${WHEEL.map((p) => `<div${p.hits ? '' : ' class="none"'}>${p.short}<span class="big">${p.hits}번</span></div>`).join('')}</div><p>여행 때 돌리던 그 룰렛이야. 가운데를 눌러봐.</p></div></section>`;
}
function memberView() {
  const p = CREW[state.who], most = Math.max(...p.daily);
  return `<section style="--who:${p.color}"><div class="r-deal deal"><button type="button" class="r-flip" data-act="flip" aria-label="${p.name}, ${p.nick}, ${p.total}개. ${p.fact} 눌러서 뒤집기">
      <span class="r-face"><span class="r-n big${p.total > 999 ? ' long' : ''}">${count(p.total)}</span><img src="${p.photo}" alt=""><span class="r-bio"><span>${p.name}</span><span class="big">${p.nick}</span><span>${p.fact}</span></span><span class="r-foil"></span></span>
      <span class="r-face back"><span class="big">${p.short}의<br>8일</span><span class="r-daily">${p.daily.map((n, i) => `<span>${n}<i style="--bar:${(n / most) * 78}%"></i>${i + 5}</span>`).join('')}</span></span></button></div>
    <div class="r-six" role="group" aria-label="멤버 고르기">${CREW.map((x, i) => `<button type="button" class="press" data-act="who" data-arg="${i}" aria-label="${x.name}" aria-pressed="${i === state.who}"><img src="${x.photo}" alt=""></button>`).join('')}</div></section>`;
}
function noteView() {
  return `<section class="r-notes"><h2>방명록</h2>${people(state.me)}
    <div class="r-paper r-lift pop"><textarea rows="4" maxlength="140" aria-label="여행 소감" placeholder="여행 소감을 적어주세요">${esc(state.draft)}</textarea></div>
    <div class="r-send"><button type="button" class="pill press" data-act="send">붙이기</button><span role="status"></span></div><div class="r-wall"></div></section>`;
}
function drawWall() {
  const wall = $('.r-wall');
  if (!wall) return;
  wall.innerHTML = Object.entries(state.notes).filter(([name]) => FIVE.some((p) => p.name === name)).sort(([, a], [, b]) => b.at - a.at).map(([name, note]) => {
    const i = FIVE.findIndex((p) => p.name === name);
    return `<article class="slam" style="background:${NOTE_COLORS[i]}"><p>${esc(note.msg)}</p><p>${FIVE[i].short}</p></article>`;
  }).join('');
}

const background = (at) => SLIDES[at].bg ?? DAYS[state.day].color;
function draw() { stage.innerHTML = SLIDES[state.at].html(); }
function paint(from) {
  const { ink, next } = SLIDES[state.at];
  card.classList.toggle('wide', state.at === FILM_SLIDE);
  for (const [name, value] of [['--from', from], ['--bg', background(state.at)], ['--ink', ink], ['--on-ink', ink === BLACK ? WHITE : BLACK]]) card.style.setProperty(name, value);
  $('.r-bars').setAttribute('aria-label', `${LAST + 1}장 중 ${state.at + 1}번째`);
  root.querySelectorAll('.r-bars span').forEach((bar, i) => bar.classList.toggle('on', i <= state.at));
  $('.r-back').hidden = state.at === 0;
  $('.r-next').textContent = next();
}
function restart(el, name) { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }
function stop() { clearInterval(timer); clearTimeout(timer); cancelAnimationFrame(frame); }
function go(at) {
  const from = background(state.at);
  stop();
  if (state.at === 0 && at === 1 && !band) setSound(true);
  if (at === 0) Object.assign(state, { day: 0, who: 0, guess: null });
  Object.assign(state, { at, asking: false, status: '' });
  paint(from); draw(); restart($('.r-flood'), 'run'); tune(); band?.sound('pop');
  SLIDES[at].enter?.();
  SLIDES[at + 1]?.html().match(/(?<=<img[^>]*src=")[^"]+/g)?.forEach((src) => { new Image().src = src; }); // ready before the next tap
}

function climb(ms, show) {
  if (calm.matches) return;
  const begin = performance.now();
  const run = (now) => {
    const x = Math.min(1, Math.max(0, now - begin) / ms);
    show(1 - (1 - x) ** 4);
    if (x < 1) frame = requestAnimationFrame(run);
  };
  run(begin);
}
function countMember() { climb(900, (p) => { $('.r-n').textContent = count(CREW[state.who].total * p); }); }
function sweep() {
  const show = (hour) => {
    const done = hour >= 24;
    $('.r-hours').setAttribute('d', HOURS.map((_, h) => (h < hour && !(done && h === BUSIEST) ? wedge(h) : '')).join(''));
    $('.r-peak').setAttribute('d', done ? wedge(BUSIEST) : '');
    $('.r-hand').style.transform = `rotate(${(done ? 24 + BUSIEST + 0.5 : hour) * 15}deg)`;
    $('.r-hour').textContent = hourName(done ? BUSIEST : hour);
    $('.r-clock p').style.opacity = done ? 1 : 0;
  };
  if (calm.matches) { show(24); return; }
  let hour = 0;
  show(0);
  timer = setInterval(() => { hour += 1; show(hour); band?.sound(hour < 24 ? 'tick' : 'win'); if (hour >= 24) clearInterval(timer); }, 75);
}
function printReceipt() {
  if (calm.matches) return;
  $('.r-sum').textContent = '¥0';
  let line = 0;
  timer = setInterval(() => { line += 1; band?.sound('tick'); if (line === 14) { clearInterval(timer); climb(1000, (p) => { $('.r-sum').textContent = '¥' + count(SPENT * p); }); } }, 157);
}
function burst() {
  band?.sound('win');
  if (calm.matches) return;
  const box = $('.r-confetti');
  for (let i = 0; i < 26; i += 1) {
    const bit = document.createElement('span'), turn = i * 2.4, far = 24 + ((i * 37) % 50);
    bit.style.cssText = `width:${8 + (i % 3) * 5}px;height:${14 + (i % 4) * 4}px;background:${CONFETTI[i % 6]}`;
    box.append(bit);
    bit.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: `translate(${Math.cos(turn) * far}cqw, ${Math.sin(turn) * far - 14}cqh) rotate(${(i * 97) % 720}deg)`, opacity: 0 }],
      { duration: 1600, delay: (i % 5) * 30, easing: 'cubic-bezier(.1,.7,.5,1)' }).onfinish = () => bit.remove();
  }
}

function tune() {
  if (!band) return;
  const film = $('video'), filmPlaying = !!film && !film.paused && !film.ended;
  band.level = state.at === 0 ? 0 : state.at < 3 ? 1 : 2;
  band.fade(!state.sound || filmPlaying ? 0 : state.at === FILM_SLIDE ? 0.18 : 0.5);
}
function setSound(on) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (on && !band && Audio) { band = new Band(new Audio()); band.play(); }
  if (!band) return;
  if (on) band.ctx.resume();
  state.sound = on;
  $('.r-sound').setAttribute('aria-pressed', String(on));
  tune();
}
function watchFilm() {
  const film = $('video');
  if (!film) return;
  for (const type of ['play', 'pause', 'ended']) film.addEventListener(type, () => tune());
}
document.addEventListener('visibilitychange', () => { if (band) band.ctx[document.hidden ? 'suspend' : 'resume'](); });

async function api(kind, body) {
  const res = await fetch('/api/recap' + (kind ? '?kind=' + kind : ''), body
    ? { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? '연결이 잠시 안 돼요. 다시 시도해 주세요.');
  return data;
}
async function loadShared() {
  drawWall();
  try {
    const { notes, votes } = await api();
    Object.assign(state, { notes, votes });
    drawWall();
  } catch (err) {
    console.error('recap load failed', err);
    if (state.at === NOTES_SLIDE) say('방명록을 불러오지 못했어요.');
  }
}
function say(text) { const line = $('.r-send [role="status"]'); if (line) line.textContent = text; }
async function send(button) {
  const msg = $('textarea').value.trim(), by = state.me;
  if (!by) { say('이름을 먼저 골라 주세요.'); return; }
  if (!msg) { say('여행 소감을 적어주세요.'); return; }
  button.disabled = true;
  try {
    const note = await api('note', { by, msg });
    state.notes = { ...state.notes, [by]: note };
    state.draft = '';
    if (state.at === NOTES_SLIDE) { $('textarea').value = ''; say('붙였어요.'); drawWall(); burst(); }
  } catch (err) { say(err.message); } finally { button.disabled = false; }
}
async function vote() {
  const { day } = DAYS[state.day], by = state.me;
  if (!by) { state.asking = !state.asking; draw(); return; }
  const before = state.votes, off = Number(before[by]) === day;
  const { [by]: _, ...others } = before;
  Object.assign(state, { votes: off ? others : { ...others, [by]: day }, status: '', asking: false });
  draw();
  if (!off) burst();
  try { await api('vote', { by, day: off ? null : day }); } catch (err) {
    Object.assign(state, { votes: before, status: err.message });
    if (state.at === DAYS_SLIDE) draw();
  }
}

const ACTIONS = {
  blocked() {
    clearTimeout(noticeTimer);
    band?.sound('no'); restart(card, 'shake');
    $('.r-notice').innerHTML = '<span>못 나가. 리캡만 볼 수 있어</span>';
    noticeTimer = setTimeout(() => { $('.r-notice').textContent = ''; }, 2600);
  },
  sound: () => setSound(!state.sound),
  back: () => go(state.at - 1),
  next: () => go(state.at === LAST ? 0 : state.at + 1),
  guess(i) {
    if (state.guess) return;
    state.guess = { who: Number(i), shown: false }; draw(); band?.sound('drum');
    timer = setTimeout(() => { state.guess.shown = true; draw(); if (state.guess.who === 0) burst(); else band?.sound('no'); }, calm.matches ? 0 : 1100);
  },
  plead(_, button) {
    const box = $('.r-stamps'), next = STAMPS[box.children.length];
    if (!next) return;
    box.insertAdjacentHTML('beforeend', stamp(next)); band?.sound('no');
    if (box.children.length === STAMPS.length) button.textContent = '그만 신청해';
  },
  // The pointer all but stops on 지원 (252 to 324 degrees), hesitates, then slips on to 승남.
  spin(_, button) {
    if (button.disabled) return;
    const disc = $('.r-turn'), laps = Number(disc.dataset.laps ?? 0) + 5, odds = $('.r-odds > div');
    const turn = (deg, time) => { disc.style.transition = calm.matches ? 'none' : 'transform ' + time; disc.style.transform = `rotate(${laps * 360 - deg}deg)`; };
    disc.dataset.laps = laps; button.disabled = true; odds.hidden = true;
    $('.r-wheel h2').textContent = '지원 나와라'; band?.sound('drum');
    turn(261, '3s cubic-bezier(.12, .7, .15, 1)');
    timer = setTimeout(() => {
      turn(236, '.5s cubic-bezier(.5, 0, .2, 1.6)');
      timer = setTimeout(() => {
        button.disabled = false; odds.hidden = false; band?.sound('win');
        $('.r-wheel h2').textContent = '지원만 또 피했어';
        $('.r-odds p').textContent = '여행 중 룰렛 6번, 총 ¥11,474. 지원은 4번 들어가서 한 번도 안 걸리고 집에 갔어.';
      }, calm.matches ? 0 : 600);
    }, calm.matches ? 0 : 3700);
  },
  day(i) { const from = background(DAYS_SLIDE); Object.assign(state, { day: Number(i), asking: false, status: '' }); paint(from); draw(); band?.sound('pop'); },
  who(i) { stop(); state.who = Number(i); draw(); band?.sound('pop'); countMember(); },
  flip(_, el) { const back = el.classList.toggle('flipped'); el.style.setProperty('--turn', back ? '180deg' : '0deg'); band?.sound('pop'); },
  me(name) {
    state.me = name;
    try { localStorage.setItem('tripMember', name); } catch { /* storage blocked: ask each visit */ }
    if (state.at === DAYS_SLIDE) { vote(); return; }
    root.querySelectorAll('.r-notes .r-people button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.arg === name)));
    say('');
  },
  vote,
  send: (_, el) => send(el),
};
root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || swiped) return;
  const { act, arg } = el.dataset;
  ACTIONS[act](arg, el);
  // redrawing removes the pressed button: hand the focus to its replacement
  if (!el.isConnected) stage.querySelector(`[data-act="${act}"]${arg === undefined ? '' : `[data-arg="${arg}"]`}`)?.focus({ preventScroll: true });
});
root.addEventListener('input', (e) => { if (e.target.matches('textarea')) state.draft = e.target.value; });

function step(way) {
  if (state.at === DAYS_SLIDE && DAYS[state.day + way]) ACTIONS.day(state.day + way);
  else if (state.at === CREW_SLIDE && CREW[state.who + way]) ACTIONS.who(state.who + way);
  else if (SLIDES[state.at + way]) go(state.at + way);
}
card.addEventListener('pointermove', (e) => {
  if (calm.matches) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty('--px', (((e.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
  card.style.setProperty('--py', (((e.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
});
card.addEventListener('pointerdown', (e) => { grab = e.target.closest('textarea, video') ? null : [e.clientX, e.clientY]; });
card.addEventListener('pointercancel', () => { grab = null; });
card.addEventListener('pointerup', (e) => {
  if (!grab) return;
  const dx = e.clientX - grab[0], dy = e.clientY - grab[1];
  grab = null;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  swiped = true; setTimeout(() => { swiped = false; }, 50); // the click that ends a swipe presses nothing
  step(dx < 0 ? 1 : -1);
});
card.addEventListener('dragstart', (e) => e.preventDefault());
// Captured before the trip page's own arrow keys, which would turn its days behind the blur.
window.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.closest?.('textarea, video')) return;
  e.stopPropagation(); e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1);
}, true);

paint(background(0)); draw(); loadShared();
