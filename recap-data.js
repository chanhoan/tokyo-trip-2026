import { MEMBERS } from './members.js';

export const BLACK = '#000000';
export const WHITE = '#ffffff';
export const LIME = '#dbff45';
export const PINK = '#ff9acb';
export const ALBUM = 'https://photos.app.goo.gl/VbK4XjspMUatFtb1A';
export const FILM = 'recap-film.mp4'; // 16:9 highlight video; empty shows 영상 준비 중

const img = (name) => 'recap-img/' + name + '.webp';
export const COVER = img('6-14');
export const FINALE = img('11-23');
export const POSTER = img('film');

// The recap goes by date only: the real route differed from the planned one in index.html, so no place names here.
export const DAYS = [
  { day: 5, dow: '토요일', color: '#a98bff', title: '첫날 밤', photos: [['5-18', '밤에 불 켜진 오층탑'], ['5-1', '빗방울 맺힌 비행기 창밖 날개'], ['5-21', '편의점에서 사 온 야식']] },
  { day: 6, dow: '일요일', color: '#ffa51f', title: '뛰고 나서 텐동', photos: [['6-6', '강을 따라 달리는 뒷모습'], ['6-5', '강 건너 높은 전파탑'], ['6-16', '튀김이 넘치는 텐동과 맥주']] },
  { day: 7, dow: '월요일', color: '#6c9dff', title: '온천, 그리고 건배', photos: [['7-24', '다섯 잔을 모아 건배'], ['7-6', '비 그친 철길'], ['7-23', '온천 남탕 입구의 남색 천']] },
  { day: 8, dow: '화요일', color: '#5cc3ff', title: '계단 위에서 단체로', photos: [['8-11', '긴 계단 꼭대기에 모여 선 모습'], ['8-13', '손 하트 안에 들어온 친구'], ['8-38', '벽에 걸린 달마']] },
  { day: 9, dow: '수요일', color: '#ff6257', title: '비 갠 항구의 밤', photos: [['9-32', '밤 항구에 불을 켠 여객선'], ['9-30', '벽돌 창고 앞 네 명의 셀카'], ['9-25', '전구가 켜진 크리스마스 마켓']] },
  { day: 10, dow: '목요일', color: '#00c46a', title: '우산 쓴 하루', photos: [['10-16', '우산 너머 고양이 전광판'], ['10-33', '맥주 세 잔으로 건배'], ['10-38', '파란 불빛의 대형 트리']] },
  { day: 11, dow: '금요일', color: '#dfa468', title: '다 같이 엄지척', photos: [['11-23', '시계탑 앞에서 엄지를 든 네 명'], ['11-12', '줄지어 걸린 등'], ['11-8', '손을 모아 겹친 모습']] },
  { day: 12, dow: '토요일', color: '#ff6fc0', title: '캐리어 끌고 집으로', photos: [['12-0', '공원 길에서 캐리어를 끄는 뒷모습'], ['12-1', '맑게 갠 마지막 날 공원']] },
].map((d) => ({ ...d, photos: d.photos.map(([name, alt]) => ({ src: img(name), alt })) }));

export const BOWLS = [img('7-14'), img('10-6'), img('5-20')];

// Counted from the shared album (2,963 items) on 2026-12-28. Most uploads first; daily = 12/5 to 12/12.
export const CREW = [
  { name: '이영석', short: '영석', photo: img('ys'), total: 1212, color: '#ffd21f', nick: '셔터 본체', fact: '혼자서 앨범의 41%. 12월 11일엔 하루에 360개를 올렸어.', daily: [72, 51, 69, 188, 232, 216, 360, 24] },
  { name: '정찬환', short: '찬환', photo: img('ch'), total: 609, color: '#ff7d55', nick: '1분에 48개', fact: '그 1분 동안 셔터에서 손을 안 뗐다는 뜻이야.', daily: [2, 26, 23, 197, 101, 43, 205, 12] },
  { name: '하지원', short: '지원', photo: img('jw'), total: 582, color: '#5cc3ff', nick: '탈주한 감독', fact: '영상 55개 중 48개가 지원 거. 나흘 만에 찍고 먼저 갔어.', daily: [79, 104, 95, 304, 0, 0, 0, 0] },
  { name: '한승남', short: '승남', photo: img('sn'), total: 349, color: '#a98bff', nick: '밤의 기록자', fact: '올린 것 중 18%가 밤 9시 이후. 비율로는 1등이야.', daily: [21, 25, 13, 85, 64, 41, 100, 0] },
  { name: '정상범', short: '상범', photo: img('sb'), total: 210, color: '#00c274', nick: '늦은 시동', fact: '첫 업로드가 셋째 날. 그 뒤로 210개를 채웠어.', daily: [0, 0, 22, 33, 61, 19, 75, 0] },
  { name: '박성원', short: '성원', photo: img('sw'), total: 1, color: '#ff9acb', nick: '제6의 멤버', fact: '딱 한 장. 근데 그 한 장에 본인을 합성해서 왔어.', daily: [0, 1, 0, 0, 0, 0, 0, 0] },
];
export const TOTAL = CREW.reduce((sum, p) => sum + p.total, 0);
// The five who can write and vote, in members.js order.
export const FIVE = MEMBERS.map((name) => CREW.find((p) => p.name === name));
export const HOURS = [2, 2, 10, 0, 0, 0, 0, 0, 0, 9, 117, 333, 167, 333, 427, 391, 401, 153, 206, 100, 68, 205, 25, 14];
export const BUSIEST = HOURS.indexOf(Math.max(...HOURS));

// From the trip's own records (places and expenses in Redis), counted on 2026-12-28.
export const SPENT = 306681;
export const PAYMENTS = 47;
export const RECEIPT = [['편의점 13번', 39946], ['야키니쿠 한 판', 39270], ['부끄부끄 메이드카페', 7560], ['영석의 혀클리너', 999]]; // the first line gets the highlighter
export const FRONTED = 158493; // paid up front by 정상범
// 룰렛 쏘기: 6 spins, ¥11,474. Clockwise from the top; hits = times drawn.
export const WHEEL = [['영석', 2], ['찬환', 2], ['상범', 1], ['승남', 1], ['지원', 0]].map(([short, hits]) => ({ ...CREW.find((p) => p.short === short), hits }));
