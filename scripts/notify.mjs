// Daily alerts for Ghayma. Runs in GitHub Actions with the FIREBASE_SA secret.
//   node notify.mjs key <file>   write the public push key for the app
//   node notify.mjs send         send today's alerts
//   node notify.mjs test         send a test alert to every phone that turned alerts on
// Logs print counts only, never accounts or phone addresses, because the repository is public.
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as webpush from 'web-push';
import { writeFileSync, readFileSync } from 'node:fs';
import { due, dayIn, pick, TEXTS_L, TITLE, lng } from './due.mjs';
import { friendly, hourIn, reminders } from './friend.mjs';
const tipsFile = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const TIPS_L = { ar: tipsFile('tips.json'), fr: tipsFile('tips.fr.json'), en: tipsFile('tips.en.json') };

const [mode, out] = process.argv.slice(2);
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SA)) });
const db = getFirestore();

// The push keys live in Firestore, where only this server can read them.
const ref = db.doc('ghayma_admin/vapid');
await db.runTransaction(async tx => { if (!(await tx.get(ref)).exists) tx.create(ref, webpush.generateVAPIDKeys()); });
const keys = (await ref.get()).data();

if (mode === 'key') { writeFileSync(out, JSON.stringify({ key: keys.publicKey })); console.log('push key written'); process.exit(0); }

webpush.setVapidDetails('https://anishamdi515-commits.github.io/ghayma/', keys.publicKey, keys.privateKey);
const docs = (await db.collectionGroup('ghayma').get()).docs;
const state = new Map();
for (const d of docs) if (d.id === 'state') state.set(d.ref.parent.parent.id, d.data());

// Weather for a city, once per run (Open-Meteo, no key; only the city's coordinates are sent).
const wxCache = new Map();
async function weatherAt(c) {
  if (!c || !isFinite(c.lat) || !isFinite(c.lon)) return null;
  const k = c.lat + ',' + c.lon;
  if (!wxCache.has(k)) wxCache.set(k, (async () => {
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon + '&daily=temperature_2m_max,temperature_2m_min,uv_index_max&timezone=auto&forecast_days=1');
      if (!r.ok) return null; const d = (await r.json()).daily;
      return { tmax: d.temperature_2m_max[0], tmin: d.temperature_2m_min[0], uv: d.uv_index_max[0] };
    } catch { return null; }
  })());
  return wxCache.get(k);
}
const MORNING = 8;   // local hour from which the day's message may go
let on = 0, sent = 0, failed = 0;
async function deliver(d, p, msg, extra) {
  try {
    await webpush.sendNotification(JSON.parse(p.sub), JSON.stringify({ title: msg.title, body: msg.body, lang: lng(p.lang) }), { TTL: 43200 });
    sent++;
    const upd = { ...extra };
    if (msg.kind) upd.recent = { ...(p.recent || {}), [msg.kind]: [msg.v, ...((p.recent || {})[msg.kind] || [])].slice(0, 3) };
    if (msg.key) {
      const s = { ...(p.sent || {}), [msg.key]: Date.now() };
      const keep = Object.keys(s).sort((x, y) => s[y] - s[x]).slice(0, 16);
      upd.sent = Object.fromEntries(keep.map(k => [k, s[k]]));
    }
    await d.ref.update(upd);
    Object.assign(p, upd);
    return true;
  } catch (e) {
    failed++;
    console.log('one alert failed, status', e.statusCode || 'none');
    if (e.statusCode === 404 || e.statusCode === 410) { await d.ref.update({ on: false }); p.on = false; }
    return false;
  }
}
for (const d of docs) {
  if (!d.id.startsWith('push-')) continue;
  const p = d.data();
  if (!p.on || !p.sub) continue;
  on++;
  const L = lng(p.lang);
  if (mode === 'test') {
    const v = pick('test', Date.now(), p.recent);
    await deliver(d, p, { kind: 'test', v, title: TITLE[L], body: TEXTS_L[L].test[v]() }, {});
    continue;
  }
  const today = dayIn(p.tz), hour = hourIn(p.tz);
  let st = null, win = null, data = null;
  try { st = state.get(d.ref.parent.parent.id) || null; win = st && st.win ? JSON.parse(st.win) : null; data = st && st.data ? JSON.parse(st.data) : null; } catch { win = null; }
  // The day's message: a rain alert, or else at most one friendly message.
  if (hour >= MORNING && p.dayDone !== today) {
    let msg = due(win, today, p.sent || {}, p.recent || {}, L), extra = { dayDone: today };
    if (!msg) {
      const city = data && data.city;
      msg = friendly({ win, today, changedMs: st && +st.t, lastFriendly: p.lastFriendly, lastKind: p.lastKind, wx: city ? await weatherAt(city) : null, lat: city ? city.lat : 1, tips: TIPS_L[L], recent: p.recent || {}, sent: p.sent || {}, lang: L });
      if (msg) extra = { ...extra, lastFriendly: today, lastKind: msg.kind.startsWith('weather') ? 'weather' : msg.kind };
    }
    if (!msg) await d.ref.update(extra);
    else await deliver(d, p, msg, extra);
  }
  // Reminders she turned on in «المزيد» (appointment, supplies, monthly self-check, screening, after birth).
  for (const r of reminders({ data, win, today, hour, sent: p.sent || {}, lang: L })) await deliver(d, p, r, {});
  // Her own daily reminder, at the hour she chose (sent up to 2 hours late if GitHub runs late).
  const ph = +p.pillH;
  if (p.on && p.pillOn && hour >= ph && hour < ph + 3 && p.pillDay !== today) {
    const v = pick('pill', today, p.recent);
    await deliver(d, p, { kind: 'pill', v, title: TITLE[L], body: TEXTS_L[L].pill[v]() }, { pillDay: today });
  }
}
console.log(`phones with alerts on: ${on}, sent: ${sent}, failed: ${failed}`);
process.exit(0);
