// The friendly daily message: at most one a day, only on a day she logged something
// or when 3 days have passed since the last one. Pure logic, no network.
import { lng, TITLE } from './due.mjs';
const D = 86400000;
const P = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const ok = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);

export function hourIn(tz, now = new Date()) {
  const f = z => +new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', hourCycle: 'h23' }).format(now);
  try { return f(tz || 'Africa/Tunis'); } catch { return f('Africa/Tunis'); }
}

export function phaseAt(win, today) {
  if (!win || win.preg || !ok(win.last) || !ok(today)) return null;
  const d = (P(today) - P(win.last)) / D, len = +win.len || 5, avg = +win.avg || 28, o = avg - 14;
  if (d < 0 || d >= avg) return null;
  if (d < len) return 'rain';
  if (d < o - 5) return 'after';
  if (d <= o + 1) return 'middle';
  return 'before';
}

export function wxKind(w) {
  if (!w) return null;
  if (w.tmax >= 32) return { k: 'hot', v: { temp: Math.round(w.tmax) } };
  if (w.tmin <= 7) return { k: 'cold', v: { temp: Math.round(w.tmin) } };
  if (w.uv >= 8) return { k: 'uv', v: { uv: Math.round(w.uv) } };
  return null;
}

const SEASON = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
const FLIP = { winter: 'summer', summer: 'winter', spring: 'autumn', autumn: 'spring' };

// Choose an item not among the last few sent of the same kind.
function choose(list, kind, seed, recent) {
  const items = list.filter(x => !x.app);
  if (!items.length) return null;
  const used = ((recent && recent[kind]) || []).slice(0, items.length - 1);
  let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = 0; i < items.length; i++) { const v = (h + i) % items.length; if (!used.includes(v)) return { v, x: items[v] }; }
  return { v: h % items.length, x: items[h % items.length] };
}

export function friendly({ win, today, changedMs, nowMs = Date.now(), lastFriendly, lastKind, wx, lat = 1, tips, recent = {}, sent = {}, lang = 'ar' }) {
  if (!tips || !ok(today)) return null;
  const since = ok(lastFriendly) ? (P(today) - P(lastFriendly)) / D : 99;
  if (since < 1) return null;
  const logged = changedMs && nowMs - changedMs < 26 * 3600e3;
  if (!logged && since < 3) return null;
  const out = (kind, key, c, vars = {}) => c && {
    kind, key, v: c.v, title: TITLE[lng(lang)],
    body: c.x.t.replace('{temp}', vars.temp).replace('{uv}', vars.uv).replace('{n}', vars.n),
  };
  if (win && !win.preg) {
    const ms = win.rn >= 12 ? 12 : win.rn >= 6 ? 6 : win.rn >= 3 ? 3 : 0;
    if (ms && !sent['cheer:' + ms]) return out('cheer', 'cheer:' + ms, choose(tips.cheer, 'cheer', ms, recent), { n: ms });
    if (win.heavy && ok(win.last) && !sent['iron:' + win.last]) return out('iron', 'iron:' + win.last, choose(tips.iron, 'iron', today, recent));
  }
  const w = wxKind(wx);
  if (w && lastKind !== 'weather') return out('weather', null, choose(tips.weather[w.k], 'weather-' + w.k, today, recent), w.v);
  const ph = phaseAt(win, today);
  if (ph) return out('phase-' + ph, null, choose(tips.phase[ph], 'phase-' + ph, today, recent));
  if (w) return out('weather', null, choose(tips.weather[w.k], 'weather-' + w.k, today, recent), w.v);
  const m = new Date(P(today)).getUTCMonth(), se = lat < 0 ? FLIP[SEASON[m]] : SEASON[m];
  return out('season-' + se, null, choose(tips.season[se], 'season-' + se, today, recent));
}

// Reminders she turned on in «المزيد»: separate from the one friendly message a day.
const RT = {
  appt: [t => 'تذكير: عندك موعد غدًا الساعة ' + t + '.', t => 'غدًا موعدك الساعة ' + t + '. غيمة تذكّرك.'],
  pads: [() => 'تذكير لطيف: تأكدي من وجود ما تحتاجينه قبل الأيام القادمة.', () => 'الأيام القادمة قريبة. هل كل ما تحتاجينه جاهز؟'],
  bse: [() => 'تذكيرك الشهري الصغير من غيمة.', () => 'حان تذكيرك الشهري. خطواته في غيمة.'],
  cx: [() => 'حان موعد فحصك الدوري. احجزي موعدًا متى ناسبك.', () => 'تذكير: فحصك الدوري مستحق هذا الشهر.'],
  pn: [() => 'تذكير: حان موعد فحصك بعد الولادة.', () => 'غيمة تذكّرك بفحص ما بعد الولادة هذه الأيام.'],
};
const RT_L = {
  ar: RT,
  fr: {
    appt: [t => 'Rappel : vous avez un rendez-vous demain à ' + t + '.', t => 'Demain, rendez-vous à ' + t + '. Ghayma vous le rappelle.'],
    pads: [() => 'Petit rappel : vérifiez que vous avez ce qu’il faut avant les prochains jours.', () => 'Les prochains jours approchent. Tout ce qu’il vous faut est prêt ?'],
    bse: [() => 'Votre petit rappel mensuel de Ghayma.', () => 'C’est l’heure de votre rappel mensuel. Les étapes sont dans Ghayma.'],
    cx: [() => 'C’est le moment de votre examen de contrôle. Prenez rendez-vous quand cela vous convient.', () => 'Rappel : votre examen de contrôle est prévu ce mois-ci.'],
    pn: [() => 'Rappel : c’est le moment de votre visite après l’accouchement.', () => 'Ghayma vous rappelle la visite d’après l’accouchement ces jours-ci.'],
  },
  en: {
    appt: [t => 'Reminder: you have an appointment tomorrow at ' + t + '.', t => 'Your appointment is tomorrow at ' + t + '. A reminder from Ghayma.'],
    pads: [() => 'A gentle reminder: check you have what you need before the coming days.', () => 'The coming days are close. Is everything you need ready?'],
    bse: [() => 'Your small monthly reminder from Ghayma.', () => 'Time for your monthly reminder. The steps are in Ghayma.'],
    cx: [() => 'It’s time for your regular check. Book it whenever suits you.', () => 'Reminder: your regular check is due this month.'],
    pn: [() => 'Reminder: it’s time for your check after giving birth.', () => 'Ghayma reminds you of your check after giving birth these days.'],
  },
};
const vary = (kind, key, arg, lang) => { let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0; const l = RT_L[lng(lang)][kind]; return l[h % l.length](arg); };
export function reminders({ data, win, today, hour, sent = {}, lang = 'ar' }) {
  const x = (data && data.x) || {}, out = [], t = P(today);
  const add = (kind, key, arg) => { if (!sent[key]) out.push({ kind: 'rem-' + kind, key, title: TITLE[lng(lang)], body: vary(kind, key, arg, lang) }); };
  for (const a of Array.isArray(x.appt) ? x.appt : []) {
    if (!a || typeof a.at !== 'string' || !ok(a.at.slice(0, 10))) continue;
    if (P(a.at.slice(0, 10)) - D === t && hour >= 18) add('appt', 'appt:' + a.at, a.at.slice(11, 16));
  }
  if (hour < 8) return out;
  if (x.pads && win && ok(win.a) && t === P(win.a) - 4 * D) add('pads', 'pads:' + win.a);
  if (x.bse && win && ok(win.last) && t === P(win.last) + ((+win.len || 5) + 3) * D) add('bse', 'bse:' + win.last);
  if (x.cx && /^\d{4}-\d\d$/.test(x.cx.last) && [3, 5, 10].includes(+x.cx.y)) {
    const [y, m] = x.cx.last.split('-').map(Number), due = new Date(Date.UTC(y + +x.cx.y, m - 1, 1)).toISOString().slice(0, 10);
    if (t >= P(due)) add('cx', 'cx:' + due);
  }
  const pe = data && data.preg && data.preg.end;
  if (ok(pe) && t === P(pe) + 42 * D) add('pn', 'pn:' + pe);
  return out;
}
