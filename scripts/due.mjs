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

// Several wordings for each alert, so the same sentence does not come back each time.
export const TEXTS = {
  pre: [
    (a, b) => 'المطر متوقع بين ' + a + ' و' + b + '.',
    (a, b) => 'قد يزورك المطر بين ' + a + ' و' + b + '.',
    (a, b) => 'تذكير لطيف: موعد المطر المتوقع من ' + a + ' إلى ' + b + '.',
    (a, b) => 'اقترب موعد المطر، والأرجح أن يكون بين ' + a + ' و' + b + '.',
    (a, b) => 'بعد يومين يبدأ موعد المطر المتوقع، ويمتد حتى ' + b + '.',
  ],
  start: [
    (a, b) => 'قد يبدأ المطر من اليوم حتى ' + b + '. سجّليه في غيمة حين يبدأ.',
    (a, b) => 'من اليوم يبدأ موعد المطر المتوقع. حين يبدأ، المسي يومه في غيمة.',
    (a, b) => 'دخلتِ أيام المطر المتوقعة حتى ' + b + '. غيمة في انتظار تسجيلك.',
    (a, b) => 'اليوم أول أيام موعد المطر. تسجيلك يجعل التوقع القادم أدق.',
  ],
  late: [
    () => 'تأخّر المطر 5 أيام عن موعده المعتاد. إن بدأ فسجّليه في غيمة.',
    () => 'لم يُسجَّل المطر بعد، وقد مرّت 5 أيام على موعده المعتاد.',
    () => 'المطر متأخر 5 أيام عن عادته. إن جاء ولم تسجّليه، المسي يومه في غيمة.',
  ],
  pill: [
    () => 'حان موعد تذكيرك اليومي.',
    () => 'تذكيرك اليومي من غيمة.',
    () => 'لا تنسي تذكيرك اليومي.',
  ],
  test: [
    () => 'هذا تنبيه تجريبي: التنبيهات تعمل على هذا الهاتف.',
    () => 'تنبيه تجريبي من غيمة: كل شيء يعمل.',
  ],
};
// Pick a wording not used in this phone's last few alerts of the same kind.
export function pick(kind, seed, recent = {}) {
  const list = TEXTS[kind], used = ((recent && recent[kind]) || []).slice(0, list.length - 1);
  let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < list.length; i++) { const v = (h + i) % list.length; if (!used.includes(v)) return v; }
  return h % list.length;
}

export function due(win, today, sent = {}, recent = {}) {
  if (!win || !ok(win.a) || !ok(win.b) || !ok(today)) return null;
  let a = P(win.a), b = P(win.b);
  const t = P(today), avg = Math.max(15, Math.min(60, Math.round(+win.avg) || 28));
  // Late: 5 days past the usual date with no new rain logged since (the app updates "last" when she logs).
  if (ok(win.last) && t === P(win.last) + (avg + 5) * D) {
    const key = 'late:' + win.last;
    if (sent && sent[key]) return null;
    const v = pick('late', key, recent);
    return { key, kind: 'late', v, title: 'غيمة', body: TEXTS.late[v]() };
  }
  // If the app was not opened for a while, follow the usual length for at most two more months.
  for (let k = 0; b < t && k < 2; k++) { a += avg * D; b += avg * D; }
  const kind = t === a - 2 * D ? 'pre' : t === a ? 'start' : null;
  if (!kind) return null;
  const key = kind + ':' + I(a);
  if (sent && sent[key]) return null;
  const v = pick(kind, key, recent);
  return { key, kind, v, title: 'غيمة', body: TEXTS[kind][v](F(a), F(b)) };
}
