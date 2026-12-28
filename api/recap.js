import { db } from './places.js';
import { MEMBERS } from '../members.js';

const NOTES_KEY = 'recap-notes'; // member -> { msg, at }, one note each
const VOTES_KEY = 'recap-votes'; // member -> best day (5..12)
const MAX_NOTE = 140;

export function parseNote(body) {
  const msg = typeof body?.msg === 'string' ? body.msg.trim() : '';
  if (!MEMBERS.includes(body?.by) || !msg || msg.length > MAX_NOTE) return null;
  return { by: body.by, msg };
}

export function parseBestDay(body) {
  if (!MEMBERS.includes(body?.by)) return null;
  if (body.day !== null && (!Number.isInteger(body.day) || body.day < 5 || body.day > 12)) return null;
  return { by: body.by, day: body.day };
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const [notes, votes] = await Promise.all([db().hgetall(NOTES_KEY), db().hgetall(VOTES_KEY)]);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ notes: notes ?? {}, votes: votes ?? {} });
    }
    if (req.method === 'PUT' && req.query?.kind === 'note') {
      const note = parseNote(req.body);
      if (!note) return res.status(400).json({ error: '이름과 여행 소감을 확인해 주세요.' });
      const item = { msg: note.msg, at: Date.now() };
      await db().hset(NOTES_KEY, { [note.by]: item });
      return res.status(200).json(item);
    }
    if (req.method === 'PUT' && req.query?.kind === 'vote') {
      const vote = parseBestDay(req.body);
      if (!vote) return res.status(400).json({ error: '이름과 날짜를 확인해 주세요.' });
      await (vote.day === null ? db().hdel(VOTES_KEY, vote.by) : db().hset(VOTES_KEY, { [vote.by]: vote.day }));
      return res.status(200).json(vote);
    }
    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).end();
  } catch (err) {
    console.error('recap api failed', err);
    return res.status(500).json({ error: '저장소에 연결하지 못했어요.' });
  }
}
