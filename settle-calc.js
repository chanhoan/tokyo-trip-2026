// Shared by settle.html and settle.check.mjs. Amounts are whole yen.
export const yen = (n) => '¥' + n.toLocaleString('ja-JP');

/**
 * Per-person totals for the 총무 model: each 차수 is split evenly among its 참석자,
 * and the leftover yen of an uneven split stays with whoever paid it.
 * 중간 송금 (money already sent between members mid-trip) moves the balance: the sender owes that much less,
 * the receiver is owed that much less.
 * @param {{amount:number,payer:string,split:string[]}[]} expenses
 * @param {string[]} members
 * @param {{amount:number,from:string,to:string}[]} [transfers]
 * @returns {{name:string,paid:number,owed:number,moved:number,net:number}[]} moved = sent − received; net > 0 receives, net < 0 sends
 */
export function settle(expenses, members, transfers = []) {
  const names = [...new Set([...members, ...expenses.flatMap((e) => [e.payer, ...e.split]), ...transfers.flatMap((t) => [t.from, t.to])])];
  const paid = new Map(names.map((n) => [n, 0]));
  const owed = new Map(names.map((n) => [n, 0]));
  const moved = new Map(names.map((n) => [n, 0]));
  for (const e of expenses) {
    const share = Math.floor(e.amount / e.split.length);
    paid.set(e.payer, paid.get(e.payer) + e.amount);
    e.split.forEach((n) => owed.set(n, owed.get(n) + share));
    owed.set(e.payer, owed.get(e.payer) + e.amount - share * e.split.length);
  }
  for (const t of transfers) {
    moved.set(t.from, moved.get(t.from) + t.amount);
    moved.set(t.to, moved.get(t.to) - t.amount);
  }
  return names.map((name) => ({ name, paid: paid.get(name), owed: owed.get(name), moved: moved.get(name), net: paid.get(name) - owed.get(name) + moved.get(name) }));
}

/** Who sends whom how much right now: everyone settles with the 총무. */
export function payments(rows, treasurer) {
  return rows
    .filter((r) => r.name !== treasurer && r.net !== 0)
    .sort((a, b) => Math.abs(b.net) - Math.abs(a.net))
    .map((r) => (r.net < 0 ? { from: r.name, to: treasurer, amount: -r.net } : { from: treasurer, to: r.name, amount: r.net }));
}

/** 이/가 after a Korean name: 가 when the last syllable has no final consonant. */
export const iGa = (name) => ((name.charCodeAt(name.length - 1) - 0xac00) % 28 === 0 ? '가' : '이');

/**
 * Degrees to turn the roulette so slice `index` of `n` stops under the pin at the top.
 * Slices run clockwise from the top; `offset` (−0.5…0.5) is where inside the slice the pin lands, kept off the edges.
 */
export function wheelAngle(index, n, offset) {
  return 360 * 6 - (index + 0.5 + offset * 0.8) * (360 / n);
}

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
/** Server timestamp → "12/5 14:35:07" on the trip's clock (Tokyo, same as Korea), whatever the device's time zone. */
export function when(at) {
  const p = Object.fromEntries(clock.formatToParts(at).map((x) => [x.type, x.value]));
  return `${Number(p.month)}/${Number(p.day)} ${p.hour}:${p.minute}:${p.second}`; // some locales pad the day even when asked for 'numeric'
}

/** Configured 총무, or whoever paid the most. */
export function treasurerOf(rows, configured) {
  if (configured && rows.some((r) => r.name === configured)) return configured;
  return rows.reduce((best, r) => (r.paid > best.paid ? r : best), rows[0]).name;
}

export function shareText(rows, treasurer, expenses, transfers = []) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const lines = payments(rows, treasurer).map((p) => `${p.from} → ${p.to} ${yen(p.amount)}`);
  const sent = transfers.reduce((s, t) => s + t.amount, 0);
  return [`[도쿄 여행 정산] 총무 ${treasurer}`, ...(lines.length ? lines : ['더 주고받을 돈 없음']), `총 지출 ${yen(total)} · ${expenses.length}건`,
    ...(transfers.length ? [`중간 송금 ${yen(sent)} · ${transfers.length}건 반영`] : [])].join('\n');
}
