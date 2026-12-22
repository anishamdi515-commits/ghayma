// Daily alerts for Ghayma. Runs in GitHub Actions with the FIREBASE_SA secret.
//   node notify.mjs key <file>   write the public push key for the app
//   node notify.mjs send         send today's alerts
//   node notify.mjs test         send a test alert to every phone that turned alerts on
// Logs print counts only, never accounts or phone addresses, because the repository is public.
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as webpush from 'web-push';
import { writeFileSync } from 'node:fs';
import { due, dayIn, pick, TEXTS } from './due.mjs';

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

let on = 0, sent = 0, failed = 0;
for (const d of docs) {
  if (!d.id.startsWith('push-')) continue;
  const p = d.data();
  if (!p.on || !p.sub) continue;
  on++;
  let msg;
  if (mode === 'test') { const v = pick('test', Date.now(), p.recent); msg = { key: null, kind: 'test', v, title: 'غيمة', body: TEXTS.test[v]() }; }
  else {
    let win = null;
    try { const st = state.get(d.ref.parent.parent.id); win = st && st.win ? JSON.parse(st.win) : null; } catch { win = null; }
    msg = due(win, dayIn(p.tz), p.sent || {}, p.recent || {});
  }
  if (!msg) continue;
  try {
    await webpush.sendNotification(JSON.parse(p.sub), JSON.stringify({ title: msg.title, body: msg.body }), { TTL: 86400 });
    sent++;
    const recent = { ...(p.recent || {}), [msg.kind]: [msg.v, ...((p.recent || {})[msg.kind] || [])].slice(0, 3) };
    await d.ref.update({ recent });
    if (msg.key) {
      const s = { ...(p.sent || {}), [msg.key]: Date.now() };
      const keep = Object.keys(s).sort((x, y) => s[y] - s[x]).slice(0, 12);
      await d.ref.update({ sent: Object.fromEntries(keep.map(k => [k, s[k]])) });
    }
  } catch (e) {
    failed++;
    console.log('one alert failed, status', e.statusCode || 'none');
    if (e.statusCode === 404 || e.statusCode === 410) await d.ref.update({ on: false });
  }
}
console.log(`phones with alerts on: ${on}, sent: ${sent}, failed: ${failed}`);
process.exit(0);
