// Which alert, if any, a phone gets today. Pure logic, no network.
// win = {a, b, avg}: first and last likely day of the next rain (YYYY-MM-DD), saved by the app.
export const MONTHS = ['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const D = 86400000;
const P = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const I = t => new Date(t).toISOString().slice(0, 10);
export const MONTHS_L = {
  ar: MONTHS,
  fr: ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
  en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
};
export const lng = l => (l === 'fr' || l === 'en') ? l : 'ar';
export const TITLE = { ar: 'غيمة', fr: 'Ghayma', en: 'Ghayma' };
const F = (t, l = 'ar') => { const d = new Date(t); return d.getUTCDate() + ' ' + MONTHS_L[lng(l)][d.getUTCMonth()]; };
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
// The same alerts in French and English, with as many wordings as the Arabic ones, in the same order.
export const TEXTS_L = {
  ar: TEXTS,
  fr: {
    pre: [
      (a, b) => 'La pluie est prévue entre le ' + a + ' et le ' + b + '.',
      (a, b) => 'La pluie pourrait arriver entre le ' + a + ' et le ' + b + '.',
      (a, b) => 'Petit rappel : la pluie est attendue du ' + a + ' au ' + b + '.',
      (a, b) => 'La pluie approche, le plus probable entre le ' + a + ' et le ' + b + '.',
      (a, b) => 'Dans deux jours commence la période de pluie prévue, jusqu’au ' + b + '.',
    ],
    start: [
      (a, b) => 'La pluie peut commencer à partir d’aujourd’hui et jusqu’au ' + b + '. Notez-la dans Ghayma quand elle arrive.',
      (a, b) => 'La période de pluie prévue commence aujourd’hui. Quand elle arrive, touchez le jour dans Ghayma.',
      (a, b) => 'Vous êtes dans les jours de pluie prévus, jusqu’au ' + b + '. Ghayma attend votre saisie.',
      (a, b) => 'Aujourd’hui commence la période de pluie. Votre saisie rend la prochaine prévision plus précise.',
    ],
    late: [
      () => 'La pluie a 5 jours de retard sur sa date habituelle. Si elle a commencé, notez-la dans Ghayma.',
      () => 'Aucune pluie notée, alors que sa date habituelle est passée de 5 jours.',
      () => 'La pluie a 5 jours de retard. Si elle est venue sans être notée, touchez le jour dans Ghayma.',
    ],
    pill: [() => 'C’est l’heure de votre rappel du jour.', () => 'Votre rappel du jour, de la part de Ghayma.', () => 'N’oubliez pas votre rappel du jour.'],
    test: [() => 'Alerte de test : les alertes fonctionnent sur ce téléphone.', () => 'Alerte de test de Ghayma : tout fonctionne.'],
  },
  en: {
    pre: [
      (a, b) => 'Rain is expected between ' + a + ' and ' + b + '.',
      (a, b) => 'The rain may come between ' + a + ' and ' + b + '.',
      (a, b) => 'A gentle reminder: rain is expected from ' + a + ' to ' + b + '.',
      (a, b) => 'The rain is getting close, most likely between ' + a + ' and ' + b + '.',
      (a, b) => 'In two days the expected rain days begin, lasting until ' + b + '.',
    ],
    start: [
      (a, b) => 'The rain may start any day from today until ' + b + '. Log it in Ghayma when it starts.',
      (a, b) => 'The expected rain days start today. When it comes, tap the day in Ghayma.',
      (a, b) => 'You’re in the expected rain days until ' + b + '. Ghayma is ready for your entry.',
      (a, b) => 'Today is the first of the expected rain days. Logging it makes the next prediction more accurate.',
    ],
    late: [
      () => 'The rain is 5 days later than usual. If it has started, log it in Ghayma.',
      () => 'No rain logged yet, and it’s 5 days past the usual date.',
      () => 'The rain is 5 days late. If it came and wasn’t logged, tap the day in Ghayma.',
    ],
    pill: [() => 'Time for your daily reminder.', () => 'Your daily reminder from Ghayma.', () => 'Don’t forget your daily reminder.'],
    test: [() => 'Test alert: alerts work on this phone.', () => 'Test alert from Ghayma: everything works.'],
  },
};
// Pick a wording not used in this phone's last few alerts of the same kind.
export function pick(kind, seed, recent = {}) {
  const list = TEXTS[kind], used = ((recent && recent[kind]) || []).slice(0, list.length - 1);
  let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < list.length; i++) { const v = (h + i) % list.length; if (!used.includes(v)) return v; }
  return h % list.length;
}

export function due(win, today, sent = {}, recent = {}, lang = 'ar') {
  const L = lng(lang), X = TEXTS_L[L];
  if (!win || !ok(win.a) || !ok(win.b) || !ok(today)) return null;
  let a = P(win.a), b = P(win.b);
  const t = P(today), avg = Math.max(15, Math.min(60, Math.round(+win.avg) || 28));
  // Late: 5 days past the usual date with no new rain logged since (the app updates "last" when she logs).
  if (ok(win.last) && t === P(win.last) + (avg + 5) * D) {
    const key = 'late:' + win.last;
    if (sent && sent[key]) return null;
    const v = pick('late', key, recent);
    return { key, kind: 'late', v, title: TITLE[L], body: X.late[v]() };
  }
  // If the app was not opened for a while, follow the usual length for at most two more months.
  for (let k = 0; b < t && k < 2; k++) { a += avg * D; b += avg * D; }
  const kind = t === a - 2 * D ? 'pre' : t === a ? 'start' : null;
  if (!kind) return null;
  const key = kind + ':' + I(a);
  if (sent && sent[key]) return null;
  const v = pick(kind, key, recent);
  return { key, kind, v, title: TITLE[L], body: X[kind][v](F(a, L), F(b, L)) };
}
