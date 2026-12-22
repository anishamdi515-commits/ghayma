// Which alert, if any, a phone gets today. Pure logic, no network.
// win = {a, b, avg}: first and last likely day of the next rain (YYYY-MM-DD), saved by the app.
export const MONTHS = ['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const D = 86400000;
const P = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const I = t => new Date(t).toISOString().slice(0, 10);
const F = t => { const d = new Date(t); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; };
const ok = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);

export function dayIn(tz, now = new Date()) {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now); }
  catch { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now); }
}

export function due(win, today, sent = {}) {
  if (!win || !ok(win.a) || !ok(win.b) || !ok(today)) return null;
  let a = P(win.a), b = P(win.b);
  const t = P(today), avg = Math.max(15, Math.min(60, Math.round(+win.avg) || 28));
  // Late: 5 days past the usual date with no new rain logged since (the app updates "last" when she logs).
  if (ok(win.last) && t === P(win.last) + (avg + 5) * D) {
    const key = 'late:' + win.last;
    if (sent && sent[key]) return null;
    return { key, title: 'غيمة', body: 'تأخّر المطر 5 أيام عن موعده المعتاد. إن بدأ فسجّليه في غيمة.' };
  }
  // If the app was not opened for a while, follow the usual length for at most two more months.
  for (let k = 0; b < t && k < 2; k++) { a += avg * D; b += avg * D; }
  const kind = t === a - 2 * D ? 'pre' : t === a ? 'start' : null;
  if (!kind) return null;
  const key = kind + ':' + I(a);
  if (sent && sent[key]) return null;
  const body = kind === 'pre'
    ? 'المطر متوقع بين ' + F(a) + ' و' + F(b) + '.'
    : 'قد يبدأ المطر من اليوم حتى ' + F(b) + '. سجّليه في غيمة حين يبدأ.';
  return { key, title: 'غيمة', body };
}
