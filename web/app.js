"use strict";
/* Расписание (веб). Данные пока только в браузере (localStorage). */

/* ---------- каталог (как в приложении Android) ---------- */
const S = (id, ru, e, c, r) => ({ id, get ru() { return SUBJ_NAME(id, ru); }, e, c, r });
const SUBJ = [
  S("math","Математика","🧮","#FF9F0A","313"), S("algebra","Алгебра","➗","#FF9F0A","313"), S("geometry","Геометрия","📐","#FF7A45","313"),
  S("rus","Русский язык","✏️","#FF453A","205"), S("ruslit","Русская литература","📖","#FF375F","205"), S("literature","Литература","📖","#FF375F","205"),
  S("kaz","Казахский язык","🖊️","#30B0C7","204"), S("kazlit","Казахская литература","📚","#32ADE6","204"), S("eng","Английский язык","🔤","#0A84FF","112"),
  S("inf","Информатика","💻","#5E5CE6","301"), S("hist_kz","История Казахстана","🏹","#BF5AF2","215"), S("hist_world","Всемирная история","🏛️","#A2845E","215"),
  S("hist","История","📜","#A2845E","215"), S("geo","География","🌍","#34C759","218"), S("bio","Биология","🧬","#30D158","220"),
  S("phys","Физика","⚛️","#64D2FF","308"), S("chem","Химия","🧪","#BF5AF2","310"), S("art","Изо","🎨","#FF6482","120"),
  S("music","Музыка","🎵","#FF2D92","121"), S("pe","Физкультура","⚽","#32D74B","Спортзал"), S("tech","Технология","🛠️","#8E8E93","101"),
  S("nvp","НВП","🎖️","#6C7A4F","105"), S("natural","Естествознание","🌱","#30D158","313"), S("law","Основы права","⚖️","#8E6FD8","215"),
  S("self","Самопознание","🌟","#FFD60A","313"), S("cl","Классный час","🏫","#8E8E93","313"), S("social","Обществознание","👥","#C69C6D","215"),
  S("obzh","ОБЖ","🦺","#FF9500","105"), S("prob","Вероятность и статистика","📊","#FFB340","313"), S("odnknr","ОДНКНР","🕊️","#98989D","313"),
];
const BASE_BY = Object.fromEntries(SUBJ.map((s) => [s.id, s]));
let BY = BASE_BY;
const sj = (id) => BY[id] || { ru: id || "—", e: "📘", c: "#8E8E93", r: "" };
/** Каталог + свои предметы класса (цвет проверяется, чтобы в страницу не попал чужой код). */
function rebuildBy() {
  const o = { ...BASE_BY };
  for (const c of (st && st.custom) || []) {
    if (c && /^#[0-9A-Fa-f]{6}$/.test(c.c) && /^[\w-]{1,40}$/.test(c.id)) o[c.id] = { id: c.id, ru: String(c.ru), e: String(c.e), c: c.c, r: String(c.r || "") };
  }
  BY = o;
}
const KZ_A = ["algebra","kaz","hist_kz","eng","phys","rus","geo","geometry","bio","kazlit","pe","chem","ruslit","inf","hist_world"];
const PROG = {
  kz: {
    5: ["math","kaz","hist_kz","eng","natural","rus","pe","kazlit","inf","ruslit","art","hist_world","music","tech","self","cl"],
    6: ["math","kaz","geo","eng","natural","rus","pe","hist_kz","kazlit","inf","ruslit","art","hist_world","music","tech","self","cl"],
    7: [...KZ_A,"art","tech","music","self","cl"], 8: [...KZ_A,"art","tech","music","self","cl"],
    9: [...KZ_A,"law","tech","self","cl"], 10: [...KZ_A,"nvp","self","cl"], 11: [...KZ_A,"nvp","self","cl"],
  },
  ru: {
    5: ["math","rus","hist","eng","bio","literature","geo","pe","music","art","tech","odnknr","cl"],
    6: ["math","rus","hist","eng","bio","literature","geo","pe","music","art","tech","odnknr","cl"],
    7: ["algebra","rus","hist","eng","phys","literature","geo","geometry","bio","pe","inf","social","prob","music","art","tech","cl"],
    8: ["algebra","rus","hist","eng","phys","literature","geo","geometry","bio","chem","pe","inf","social","prob","obzh","music","tech","cl"],
    9: ["algebra","rus","hist","eng","phys","literature","geo","geometry","bio","chem","pe","inf","social","prob","obzh","tech","cl"],
    10: ["algebra","rus","hist","eng","phys","literature","geo","geometry","bio","chem","pe","inf","social","obzh","cl"],
    11: ["algebra","rus","hist","eng","phys","literature","geo","geometry","bio","chem","pe","inf","social","obzh","cl"],
  },
};
const hm = (s) => { const [h, m] = s.split(":"); return +h * 60 + +m; };
const BELLS = {
  1: ["08:30-09:15","09:25-10:10","10:20-11:05","11:15-12:00","12:10-12:55","13:05-13:50","14:00-14:45","14:55-15:40"],
  2: ["13:30-14:15","14:25-15:10","15:20-16:05","16:15-17:00","17:10-17:55","18:05-18:50","19:00-19:45","19:55-20:40"],
};
const bellsOf = (shift) => BELLS[shift].map((x) => { const [a, b] = x.split("-"); return { start: hm(a), end: hm(b) }; });
const HOL = {
  kz: [["Осенние","2026-10-26","2026-11-01"],["Зимние","2026-12-28","2027-01-10"],["Весенние","2027-03-22","2027-03-28"],["Летние","2027-05-26","2027-08-31"]],
  ru: [["Осенние","2026-10-26","2026-11-03"],["Зимние","2026-12-31","2027-01-10"],["Весенние","2027-03-27","2027-04-04"],["Летние","2027-05-27","2027-08-31"]],
};

function genWeek(program, grade, six) {
  const ids = (PROG[program] || PROG.kz)[grade] || PROG.kz[7];
  const hasCl = ids.includes("cl");
  const pool = ids.filter((x) => x !== "cl");
  const counts = [6, 7, 7, 6, 7, six ? 4 : 0];
  let k = 0;
  return counts.map((n, d) => {
    const arr = [];
    if (d === 0 && hasCl && n > 0) arr.push({ subj: "cl", room: BY.cl.r });
    let guard = 0;
    while (arr.length < n && guard++ < 80) {
      const s = pool[(k++ + d * 3) % pool.length];
      if (arr.some((l) => l.subj === s)) continue;
      arr.push({ subj: s, room: BY[s].r });
    }
    return arr;
  });
}

/* ---------- состояние ---------- */
const KEY = "ss_web_v1";
function fresh(grade = 7, program = "kz", shift = 1, six = false) {
  return { grade, program, shift, six, week: genWeek(program, grade, six), overrides: [], bells: [], custom: [], setup: false };
}
let st = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { return fresh(); } })();
const save = () => { rebuildBy(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
st.bells = st.bells || []; st.custom = st.custom || []; rebuildBy();
const bellsFor = () => (st.bells && st.bells.length ? st.bells : bellsOf(st.shift));
const canEdit = () => !cls || !!cls.editor;

/* ---------- даты ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = (d) => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7));
const DOW = CAL.dow;
const DOWL = CAL.dowl;
const MON = CAL.mon;
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const holidayOn = (d) => { const k = iso(d); const h = (HOL[st.program] || HOL.kz).find((x) => k >= x[1] && k <= x[2]); return h ? h[0] : null; };
const days = () => (st.six ? 6 : 5);

/** Уроки даты: постоянное расписание + замены недели. all=true добавляет отменённые уроки (для экранов правки). */
function lessonsOf(d, all = false) {
  const dow = (d.getDay() + 6) % 7;
  if (dow >= days()) return [];
  const base = st.week[dow] || [];
  const wk = iso(mondayOf(d));
  const ov = st.overrides.filter((o) => o.week === wk && o.day === dow);
  const n = Math.max(base.length, ...ov.map((o) => o.idx + 1), 0);
  const bells = bellsFor();
  const out = [];
  for (let i = 0; i < n; i++) {
    const o = ov.find((x) => x.idx === i);
    const l = o ? o.lesson : base[i];
    const b = bells[i];
    if (!b) continue;
    if (l) out.push({ idx: i, subj: l.subj, room: l.room || "", start: b.start, end: b.end, replaced: !!o });
    else if (o && all) out.push({ idx: i, subj: (base[i] || {}).subj || "", room: (base[i] || {}).room || "", start: b.start, end: b.end, replaced: true, cancelled: true });
  }
  return out;
}

/** Что сейчас: урок, перемена, до начала, закончились, выходной, каникулы. */
function nowInfo(t = new Date()) {
  const m = t.getHours() * 60 + t.getMinutes();
  const hol = holidayOn(t);
  if (hol) return { phase: "HOLIDAY", hol, list: [] };
  const list = lessonsOf(t);
  if (!list.length) return { phase: (t.getDay() + 6) % 7 >= days() ? "DAYOFF" : "EMPTY", list };
  if (m < list[0].start) return { phase: "BEFORE", list, next: 0, left: list[0].start - m };
  for (let i = 0; i < list.length; i++) {
    const l = list[i];
    if (m >= l.start && m < l.end) return { phase: "LESSON", list, cur: i, left: l.end - m, total: l.end - l.start, done: m - l.start };
    if (i + 1 < list.length && m >= l.end && m < list[i + 1].start) return { phase: "BREAK", list, next: i + 1, left: list[i + 1].start - m };
  }
  return { phase: "AFTER", list };
}

/* ---------- отрисовка ---------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const GEAR = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>';
let sel = iso(new Date());          // выбранный день в полосе
let weekShift = 0;                  // сдвиг недели (в неделях) для полосы дней

/** живые сцены для героя вне уроков; позиции считаются по номеру, чтобы страница не менялась при каждой перерисовке */
function scene(kind) {
  const r = (i, m, o = 0) => ((i * 53 + o) % m);
  let h = `<div class="scene sc-${kind}" aria-hidden="true">`;
  if (kind === "sparks" || kind === "stars") for (let i = 0; i < (kind === "stars" ? 16 : 12); i++) h += `<i style="--x:${4 + r(i, 90, 7)}%;--y:${8 + r(i, 78, 19)}%;--d:${(r(i, 40) / 10).toFixed(1)}s;--t:${(2.6 + r(i, 30) / 10).toFixed(1)}s;--s:${kind === "stars" ? 2 + r(i, 3) : 8 + r(i, 8)}px"></i>`;
  if (kind === "stars") h += `<u class="moon"></u>`;
  if (kind === "zzz") h += `<b style="--d:0s">z</b><b style="--d:1.3s">Z</b><b style="--d:2.6s">z</b>`;
  if (kind === "steam") h += `<b style="--d:0s">~</b><b style="--d:.9s">~</b><b style="--d:1.8s">~</b>`;
  if (kind === "sun") h += `<u class="rays"></u><u class="disc"></u>`;
  if (kind === "waves") h += `<u class="glow"></u><svg class="wv w1" viewBox="0 0 800 40" preserveAspectRatio="none"><path d="M0 20Q100 2 200 20T400 20T600 20T800 20V40H0Z"/></svg><svg class="wv w2" viewBox="0 0 800 40" preserveAspectRatio="none"><path d="M0 22Q100 40 200 22T400 22T600 22T800 22V40H0Z"/></svg>`;
  return h + "</div>";
}
function hero(n) {
  const L = n.list;
  const row = (l) => (l ? sj(l.subj) : null);
  let pct = -1, soon = 0, ac = "", lbl = "", emo = "🙂", name = "", big = "", unit = "", meta = "", bar = "", idle = false, sc = "", fx = "";
  const hr = new Date().getHours();
  const chip = (t) => `<span class="chip">${esc(t)}</span>`;
  switch (n.phase) {
    case "LESSON": { const l = L[n.cur], s = row(l); ac = s.c; lbl = T("Урок {0} · сейчас", l.idx + 1); emo = s.e; name = s.ru; big = n.left; unit = T("мин до звонка");
      meta = chip(`${fmt(l.start)}–${fmt(l.end)}`) + (l.room ? chip(T("каб. {0}", l.room)) : "");
      pct = Math.round((n.done / n.total) * 100); soon = n.left <= 2 ? 2 : n.left <= 5 ? 1 : 0;
      bar = `<div class="bar"><i style="width:${pct}%"></i></div>`; break; }
    case "BREAK": { const l = L[n.next], s = row(l); ac = s.c; lbl = T("Перемена"); emo = "☕"; sc = "brk"; fx = "steam"; name = T("Дальше: {0}", s.ru); big = n.left; unit = T("мин до урока");
      meta = chip(`${fmt(l.start)}–${fmt(l.end)}`) + (l.room ? chip(T("каб. {0}", l.room)) : ""); break; }
    case "BEFORE": { const l = L[0], s = row(l); ac = s.c; lbl = T("Скоро школа"); emo = s.e; sc = "dawn"; fx = "sun"; name = T("Первый урок: {0}", s.ru); big = n.left > 119 ? `${Math.floor(n.left / 60)}:${String(n.left % 60).padStart(2, "0")}` : n.left; unit = n.left > 119 ? T("ч до начала") : T("мин до начала");
      meta = chip(fmt(l.start)) + (l.room ? chip(T("каб. {0}", l.room)) : ""); break; }
    case "AFTER": lbl = T("Готово"); emo = "✅"; name = T("Уроки на сегодня закончились"); idle = true; sc = hr >= 19 ? "night" : "eve"; fx = hr >= 19 ? "stars" : "sparks"; break;
    case "DAYOFF": lbl = T("Выходной"); emo = "🛋️"; name = T("Сегодня уроков нет"); idle = true; sc = "rest"; fx = "zzz"; break;
    case "EMPTY": lbl = T("Сегодня"); emo = "🙂"; name = T("Уроков нет"); idle = true; sc = "rest"; fx = "zzz"; break;
    case "HOLIDAY": lbl = T("Каникулы"); emo = "🏖️"; name = T("{0} каникулы", T(n.hol)); idle = true; sc = "sea"; fx = "waves"; break;
  }
  return `<section class="hero ${idle ? "idle" : ""}" ${ac ? `style="--sc:${ac}"` : ""} ${sc ? `data-sc="${sc}"` : ""} ${soon ? `data-soon="${soon}"` : ""}>${fx ? scene(fx) : ""}${pct >= 0 ? `<div class="liqwrap" aria-hidden="true"><div class="liq" data-p="${pct}" data-soon="${soon}" style="transform:translateY(${100 - pct}%)"><svg class="wave w2" viewBox="0 0 800 40" preserveAspectRatio="none"><path d="M0 20Q100 2 200 20T400 20T600 20T800 20V40H0Z"/></svg><svg class="wave" viewBox="0 0 800 40" preserveAspectRatio="none"><path d="M0 22Q100 40 200 22T400 22T600 22T800 22V40H0Z"/></svg></div></div>` : ""}<div class="lbl">${esc(lbl)}</div><div class="emo" aria-hidden="true">${emo}</div>
    <div class="name">${esc(name)}</div>${big !== "" ? `<div class="big"><b>${big}</b><span>${unit}</span></div>` : ""}
    ${meta ? `<div class="meta">${meta}</div>` : ""}${bar}</section>`;
}

function strip() {
  const mon = addDays(mondayOf(new Date()), weekShift * 7);
  const today = iso(new Date());
  let h = `<div class="days" data-k="days" role="tablist" aria-label="${T("Дни недели")}">`;
  for (let i = 0; i < days(); i++) {
    const d = addDays(mon, i), k = iso(d), has = lessonsOf(d).length > 0 && !holidayOn(d);
    h += `<button class="day ${k === sel ? "on" : ""} ${k === today ? "today" : ""} ${has ? "has" : ""}" role="tab" aria-selected="${k === sel}" data-d="${k}">
      <small>${DOW[i]}</small><b>${d.getDate()}</b><span class="dot"></span></button>`;
  }
  return h + "</div>";
}

function list() {
  const d = new Date(sel + "T12:00:00");
  const isToday = sel === iso(new Date());
  const hol = holidayOn(d);
  const all = hol ? [] : lessonsOf(d, true);
  const ls = all.filter((l) => !l.cancelled);
  const ed = canEdit() && !hol;
  const m = new Date().getHours() * 60 + new Date().getMinutes();
  const title = `${DOWL[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MON[d.getMonth()]}`;
  let h = `<div class="cap">${title[0].toUpperCase() + title.slice(1)}${ls.length ? ` · ${ls.length} ${PL(ls.length, T("урок"), T("урока"), T("уроков"))}` : ""}</div><div class="group${all.length ? " tl" : ""}">`;
  if (!all.length) h += `<div class="empty">${hol ? T("{0} каникулы", T(hol)) + ' <span class="bob">🏖️</span>' : T("В этот день уроков нет") + ' <span class="bob">😌</span>'}</div>`;
  all.forEach((l, k) => {
    const s = sj(l.subj);
    const cur = isToday && !l.cancelled && m >= l.start && m < l.end, past = isToday && m >= l.end;
    const pr = cur ? Math.round(((m - l.start) / (l.end - l.start)) * 100) : 0;
    h += `<div class="row ${cur ? "cur" : ""} ${past ? "past" : ""} ${l.cancelled ? "cx" : ""} ed ${isToday ? "td" : ""} ${k === 0 ? "first" : ""} ${k === all.length - 1 ? "last" : ""}" data-i="${l.idx}" role="button" tabindex="0" style="--tc:${s.c};--p:${pr}%"><i class="tls"></i><i class="tld"></i><div class="tm"><b>${fmt(l.start)}</b>${fmt(l.end)}</div>
      <div class="tile" style="background:${s.c}33">${s.e}</div>
      <div class="rn"><b>${esc(s.ru)}</b><span>${l.cancelled ? T("урок отменён") : (l.room ? T("каб. {0}", esc(l.room)) : "&nbsp;") + (l.replaced ? T(" · замена") : "")}</span></div>
      <div class="num">${l.idx + 1}</div></div>`;
  });
  if (ed && all.length < bellsFor().length) h += `<button class="row addrow" id="addl">${T("+ Добавить урок")}</button>`;
  return h + "</div>";
}

/** Экран «Неделя»: дни столбцами, уроки строками. */
function weekHtml() {
  const mon = addDays(mondayOf(new Date()), weekShift * 7), nd = days(), today = new Date();
  const bells = bellsFor(), ed = canEdit();
  const cols = Array.from({ length: nd }, (_, i) => { const d = addDays(mon, i); return { d, hol: holidayOn(d), ls: holidayOn(d) ? [] : lessonsOf(d, true) }; });
  const rows = Math.max(0, ...cols.map((c) => (c.ls.length ? Math.max(...c.ls.map((x) => x.idx)) + 1 : 0)));
  const m = today.getHours() * 60 + today.getMinutes(), tk = iso(today);
  const a = cols[0].d, z = cols[nd - 1].d;
  const range = a.getMonth() === z.getMonth() ? `${a.getDate()}–${z.getDate()} ${MON[z.getMonth()]}` : `${a.getDate()} ${MON[a.getMonth()]} – ${z.getDate()} ${MON[z.getMonth()]}`;
  let h = `<div class="wknav"><button class="round" id="wp" aria-label="${T("Прошлая неделя")}"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg></button>
    <div class="wkt"><b>${range}</b>${weekShift !== 0 ? `<button class="link" id="wt">${T("К текущей неделе")}</button>` : ""}</div>
    <button class="round" id="wn" aria-label="${T("Следующая неделя")}"><svg viewBox="0 0 24 24"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg></button></div>
    <div class="wk" style="--n:${nd}"><div></div>`;
  cols.forEach((c) => (h += `<button class="wh ${iso(c.d) === tk ? "today" : ""}" data-d="${iso(c.d)}"><small>${DOW[(c.d.getDay() + 6) % 7]}</small><b>${c.d.getDate()}</b>${c.hol ? "🏖️" : ""}</button>`));
  if (!rows) h += `<div class="wempty" style="grid-column:1/-1">${T("На этой неделе уроков нет")}</div>`;
  for (let r = 0; r < rows; r++) {
    h += `<div class="wt"><b>${bells[r] ? fmt(bells[r].start) : ""}</b><span>${r + 1}</span></div>`;
    cols.forEach((c) => {
      const l = c.ls.find((x) => x.idx === r);
      if (!l) { h += `<div class="cell empty0"></div>`; return; }
      const s = sj(l.subj), cur = iso(c.d) === tk && !l.cancelled && m >= l.start && m < l.end;
      h += `<div class="cell ${cur ? "cur" : ""} ${l.cancelled ? "cx" : ""} ${ed ? "ed" : ""}" ${ed ? `data-d="${iso(c.d)}" data-i="${r}" role="button" tabindex="0"` : ""} style="--tc:${s.c}">
        <span class="ce">${s.e}</span><span class="cn">${esc(s.ru)}</span><span class="cr">${l.cancelled ? T("отмена") : esc(l.room)}${l.replaced && !l.cancelled ? " •" : ""}</span></div>`;
    });
  }
  return h + "</div>";
}

let view = "day";
function render() {
  const t = new Date();
  const dn = DOWL[(t.getDay() + 6) % 7];
  let body;
  if (view === "week") body = `<div class="wkwrap">${weekHtml()}</div><p class="note">${canEdit() ? T("Нажмите на урок, чтобы заменить, отменить или поправить его.") : T("Это расписание класса, его правят создатель и редакторы.")}</p>`;
  else if (view === "hw") body = `<div class="hwpage">${hwHtml()}<p class="note">${cls ? T("Класс виден всем, у кого есть код.") : T("Без класса данные хранятся только в этом браузере.")}</p></div>`;
  else body = `<div class="cols"><div class="l">${hero(nowInfo())}${strip()}</div><div class="r">${list()}${hwHtml()}
    <p class="note">${cls ? T("Класс виден всем, у кого есть код.") : T("Без класса данные хранятся только в этом браузере.")}</p></div></div>`;
  const nav = Motion.nav; Motion.nav = null;
  const out = `<header class="top"><div><h1>${view === "week" ? T("Неделя") : view === "hw" ? T("Домашка") : T("Главная")}</h1><div class="sub">${dn[0].toUpperCase() + dn.slice(1)}, ${t.getDate()} ${MON[t.getMonth()]} · ${T("{0} кл · {1} смена", st.grade, st.shift)}</div></div>
    <button class="round" id="gear" aria-label="${T("Настройки")}">${GEAR}</button></header>
    ${body}`;
  if (out === render.last) return;     // ничего не изменилось: не трогаем страницу, анимации не сбрасываются
  render.last = out; $("#app").innerHTML = out;
  $("#gear").onclick = openSettings;
  liqSync();
  syncTop();
  syncDock();
  bindHw();
  document.querySelectorAll(".day").forEach((b) => (b.onclick = () => { if (b.dataset.d !== sel) Motion.nav = { t: "day", d: b.dataset.d > sel ? 1 : -1 }; sel = b.dataset.d; render(); }));
  document.querySelectorAll(".row.ed[data-i]:not(.hwrow)").forEach((r) => (r.onclick = () => openDetail(new Date(sel + "T12:00:00"), +r.dataset.i, r)));
  const al = $("#addl"); if (al) al.onclick = () => openLesson(new Date(sel + "T12:00:00"), lessonsOf(new Date(sel + "T12:00:00"), true).length);
  document.querySelectorAll(".cell.ed").forEach((c) => (c.onclick = () => openLesson(new Date(c.dataset.d + "T12:00:00"), +c.dataset.i)));
  document.querySelectorAll(".wh").forEach((b) => (b.onclick = () => { sel = b.dataset.d; view = "day"; render(); }));
  const wp = $("#wp"), wn = $("#wn"), wt = $("#wt");
  if (wp) wp.onclick = () => { weekShift--; Motion.nav = { t: "blk", d: -1 }; render(); };
  if (wn) wn.onclick = () => { weekShift++; Motion.nav = { t: "blk", d: 1 }; render(); };
  if (wt) wt.onclick = () => { Motion.nav = { t: "blk", d: weekShift > 0 ? -1 : 1 }; weekShift = 0; render(); };
  Motion.plates($("#app"));
  if (nav) { if (nav.t === "day") Motion.enterRows($("#app .r .group"), nav.d); else Motion.enterBlock($("#app .cols, #app .wkwrap, #app .hwpage"), nav.d); }
}


/* ---------- вода в карточке урока: уровень = прогресс урока, волны не сбрасываются при обновлении ---------- */
const LIQ = { p: null, t0: performance.now() };
function liqSync() {
  const q = document.querySelector(".hero .liq"); if (!q) { LIQ.p = null; return; }
  const p = +q.dataset.p, soon = +q.dataset.soon, first = LIQ.p === null, from = first ? 0 : LIQ.p, now = (performance.now() - LIQ.t0) / 1000;
  q.querySelectorAll(".wave").forEach((w, i) => { const dur = (i === 0 ? 11 : 7) * (soon ? .55 : 1); w.style.animationDuration = dur + "s"; w.style.animationDelay = -(now % dur) + "s"; });
  if (Motion.mode === "none" || from === p) { LIQ.p = p; return; }
  q.style.transition = "none"; q.style.transform = `translateY(${100 - from}%)`; q.getBoundingClientRect();
  q.style.transition = `transform ${first ? 1.8 : .9}s cubic-bezier(.5,0,.2,1)`; q.style.transform = `translateY(${100 - p}%)`; LIQ.p = p;
}

/* ---------- большой заголовок: сворачивается в строку сверху ---------- */
function syncTop() {
  let b = $("#tbar");
  if (!b) {
    b = document.createElement("div"); b.id = "tbar";
    b.innerHTML = `<b class="tbt"></b><button class="round tbg" aria-label="${T("Настройки")}">${GEAR}</button>`;
    document.body.appendChild(b); b.querySelector(".tbg").onclick = openSettings;
    const upd = () => { const p = Math.max(0, Math.min(1, (scrollY - 8) / 56)); document.documentElement.style.setProperty("--tp", p.toFixed(3)); b.classList.toggle("on", p > .6); };
    addEventListener("scroll", upd, { passive: true }); upd();
  }
  b.querySelector(".tbt").textContent = view === "week" ? T("Неделя") : view === "hw" ? T("Домашка") : T("Главная");
}

/* ---------- нижняя панель ---------- */
const DOCK = [
  ["day", T("Сегодня"), '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'],
  ["week", T("Неделя"), '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3.5v3M15 3.5v3"/>'],
  ["hw", T("Домашка"), '<path d="M5 6.5h14M5 12h14M5 17.5h8"/>'],
  ["set", T("Опции"), '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'],
];
function hwLeft() { const t = iso(new Date()); return hwItems().filter((x) => !hwl.done[x.id] && (!x.due || x.due >= t)).length; }
/* ---------- Liquid Glass: карта смещений для преломления на краях ---------- */
const LG_OK = !!(navigator.userAgentData && navigator.userAgentData.brands.some((b) => /Chromium|Chrome|Edge/.test(b.brand))) && !matchMedia("(prefers-reduced-transparency:reduce)").matches;
const lgCache = {};
function lgMap(W, H, B, pw) {
  const key = W + "x" + H + "x" + B + "x" + pw; if (lgCache[key]) return lgCache[key];
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), im = g.createImageData(W, H), R = H / 2, d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cx = Math.min(Math.max(x + .5, R), W - R), dx = x + .5 - cx, dy = y + .5 - R, dist = Math.hypot(dx, dy), inside = R - dist;
    let m = 0; if (inside < B && dist > .001) m = Math.pow(1 - Math.max(0, inside) / B, pw);
    const nx = dist > .001 ? -dx / dist : 0, ny = dist > .001 ? -dy / dist : 0, i = (y * W + x) * 4;
    d[i] = 128 + 127 * nx * m; d[i + 1] = 128 + 127 * ny * m; d[i + 2] = 128; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return (lgCache[key] = cv.toDataURL());
}
function lgFilter(id, el, B, pw, blur) {
  const W = Math.round(el.offsetWidth), H = Math.round(el.offsetHeight); if (!W || !H) return;
  let svg = $("#lgdefs"); if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.id = "lgdefs"; svg.setAttribute("width", 0); svg.setAttribute("height", 0); svg.style.position = "absolute"; document.body.appendChild(svg); }
  let f = svg.querySelector("#" + id); if (!f) { f = document.createElementNS("http://www.w3.org/2000/svg", "filter"); f.id = id; svg.appendChild(f); }
  f.setAttribute("filterUnits", "userSpaceOnUse"); f.setAttribute("x", 0); f.setAttribute("y", 0); f.setAttribute("width", W); f.setAttribute("height", H); f.setAttribute("color-interpolation-filters", "sRGB");
  f.innerHTML = `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/><feImage href="${lgMap(W, H, B, pw)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="b" in2="m" scale="0" xChannelSelector="R" yChannelSelector="G"/>`;
  el._lg = { id, map: f.querySelector("feDisplacementMap"), url: false };
}
const LG_MAX = { lgP: 42, lgS: 34, lgB: 34 };
const LG_URL = { lgP: "saturate(1.5) brightness(1.06) blur(1.2px)", lgS: "saturate(1.7) brightness(1.18)", lgB: "saturate(1.5) brightness(1.06) blur(1.2px)" };
/** панель и «+» преломляют всегда; --e (0..1) управляет только бликами капсулы */
function lgSet(e) {
  const d = $("#dock"); if (!d) return; d.style.setProperty("--e", e.toFixed(3));
  const sel = d.querySelector(".dsel"); if (!sel || !sel._lg) return;
  /* преломление по краям капсулы — только в движении, сила = --e */
  if (e > .004) { sel._lg.map.setAttribute("scale", (LG_MAX.lgS * e).toFixed(1)); if (!sel._lg.url) { sel.style.backdropFilter = sel.style.webkitBackdropFilter = `url(#lgS) ${LG_URL.lgS}`; sel._lg.url = true; } }
  else if (sel._lg.url) { sel.style.backdropFilter = sel.style.webkitBackdropFilter = ""; sel._lg.url = false; }
}
function lgApply() {
  const d = $("#dock"); if (!d) return;
  if (LG_OK && !Motion.lite) {
    [["lgP", ".dg", 15, 2.2, 1.1], ["lgB", ".dplus", 14, 2.2, .9]].forEach(([id, q, B, pw, bl]) => {
      const el = d.querySelector(q); lgFilter(id, el, B, pw, bl);
      el._lg.map.setAttribute("scale", LG_MAX[id]); el.style.backdropFilter = el.style.webkitBackdropFilter = `url(#${id}) ${LG_URL[id]}`;
    });
    const sel = d.querySelector(".dsel"); lgFilter("lgS", sel, 14, 1.5, .5); lgSet(DK.e);
  }
  d.classList.add("lg-on");
}

/* ---------- нижняя панель ---------- */
function goTab(k) {
  const order = ["day", "week", "hw"];
  if (k === "set") { openSettings(); return; }
  if (k === view) { scrollTo({ top: 0, behavior: Motion.mode === "none" ? "auto" : "smooth" }); return; }
  Motion.nav = { t: "blk", d: order.indexOf(k) > order.indexOf(view) ? 1 : -1 };
  view = k;
  if (view === "day") weekShift = Math.round((mondayOf(new Date(sel + "T12:00:00")) - mondayOf(new Date())) / 6048e5);
  render(); scrollTo(0, 0);
}
const dockIdx = () => Math.max(0, DOCK.findIndex((x) => x[0] === view));
let dockAt = -1;
/* настоящая пружина: у капсулы две кромки (ведущая жёсткая, отстающая мягкая), нажатие тоже пружина; всё прерываемо и сохраняет скорость */
const DK = { m: 0, vm: 0, tm: 0, min: 0, acl: 4, xl: 0, xr: 0, vl: 0, vr: 0, tl: 0, tr: 0, p: 1, vp: 0, tp: 1, e: 0, drag: 0, run: 0, last: 0, press: 0, pulse: 0 };
const dkMinW = 76;
function dkFull(d) { let w = 8; d.querySelectorAll(".dg button[data-t]").forEach((b) => (w += b.offsetWidth)); return w; }
function dkTabBounds(d, i) {
  const sel = d.querySelector(".dsel"), b = d.querySelectorAll(".dg button[data-t]")[i]; if (!b) return null;
  const bw = sel.offsetWidth, l = b.offsetLeft + (b.offsetWidth - bw) / 2; return { l, r: l + bw, bw };
}
function dkDraw(d) {
  const sel = d.querySelector(".dsel"), bw = sel.offsetWidth || 1, w = DK.xr - DK.xl, cx = (DK.xl + DK.xr) / 2, st = Math.max(0, w / bw - 1);
  const sx = (w / bw) * DK.p, sy = DK.p * (1 - Math.min(.1, st * .16));
  const full = dkFull(d), sh = DK.m * (4 - DK.acl), g = d.querySelector(".dg");
  g.style.width = DK.m > .002 ? (full + (dkMinW - full) * DK.m).toFixed(1) + "px" : ""; d.style.setProperty("--sh", sh.toFixed(2) + "px");
  sel.style.transform = `translateX(${cx - bw / 2}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
  /* линза: акцентные иконки внутри капсулы совпадают с серыми снизу; растяжение капсулы гасим */
  const li = sel.querySelector(".dli");
  if (li) {
    const a = 1 / sx, dd = 1 / sy, h2 = (sel.offsetHeight || 56) / 2, k = Math.max(0, w * DK.p / 2 - 3);
    if (li._w !== full) { li._w = full; li.style.width = full + "px"; }
    d.style.setProperty("--ml", (cx - k - sh).toFixed(1) + "px"); d.style.setProperty("--mr", (cx + k - sh).toFixed(1) + "px"); d.style.setProperty("--gw", full + "px");
    g.querySelectorAll("button[data-t]").forEach((b) => { if (b._ox !== b.offsetLeft) { b._ox = b.offsetLeft; b.style.setProperty("--ox", b._ox + "px"); } });
    li.style.transform = `matrix(${a.toFixed(4)},0,0,${dd.toFixed(4)},${(bw / 2 + (sh - cx) * a).toFixed(2)},${(h2 - h2 * dd).toFixed(2)})`;
  }
}
function dkSpring(x, v, t, k, z, dt) { const c = 2 * z * Math.sqrt(k), a = -k * (x - t) - c * v; v += a * dt; return [x + v * dt, v]; }
function dkStep(ts) {
  const d = $("#dock"); if (!d) { DK.run = 0; return; }
  const dt = Math.min(.034, (ts - DK.last) / 1000 || .016); DK.last = ts;
  const pro = Motion.mode === "pro", z = pro ? .66 : 1;
  const dir = (DK.tl + DK.tr) / 2 >= (DK.xl + DK.xr) / 2 ? 1 : -1;
  const kl = DK.drag ? (dir > 0 ? 170 : 430) : dir > 0 ? 150 : 330, kr = DK.drag ? (dir > 0 ? 430 : 170) : dir > 0 ? 330 : 150;
  for (let i = 0; i < 2; i++) {
    const h = dt / 2;
    [DK.xl, DK.vl] = dkSpring(DK.xl, DK.vl, DK.tl, kl, DK.drag ? .5 : z, h);
    [DK.xr, DK.vr] = dkSpring(DK.xr, DK.vr, DK.tr, kr, DK.drag ? .5 : z, h);
    [DK.p, DK.vp] = dkSpring(DK.p, DK.vp, DK.tp, 380, .62, h);
  }
  for (let i = 0; i < 2; i++) [DK.m, DK.vm] = dkSpring(DK.m, DK.vm, DK.tm, 190, .78, dt / 2);
  if (!DK.drag) { const bw0 = DK.tr - DK.tl; DK.tl = DK.acl + (4 - DK.acl) * DK.m; DK.tr = DK.tl + bw0; }
  const mset = Math.abs(DK.m - DK.tm) < .002 && Math.abs(DK.vm) < .02; if (mset) { DK.m = DK.tm; DK.vm = 0; }
  const speed = Math.max(Math.abs(DK.vl), Math.abs(DK.vr));
  const active = DK.drag || DK.press || speed > 28 || Math.abs(DK.p - 1) > .015 || performance.now() < DK.pulse;
  const tgt = active ? 1 : 0; DK.e += (tgt - DK.e) * (1 - Math.exp(-dt / (tgt ? .07 : .2)));
  const settled = Math.abs(DK.xl - DK.tl) < .15 && Math.abs(DK.xr - DK.tr) < .15 && speed < 4 && Math.abs(DK.p - DK.tp) < .002 && Math.abs(DK.vp) < .05 && mset;
  if (settled) { DK.xl = DK.tl; DK.xr = DK.tr; DK.vl = DK.vr = 0; DK.p = DK.tp; DK.vp = 0; }
  dkDraw(d);
  if (settled && !active && DK.e < .004) { DK.e = 0; DK.run = 0; lgSet(0); return; }
  lgSet(DK.e); requestAnimationFrame(dkStep);
}
function dkMin(on) { const d = $("#dock"); if (!d || DK.min === on) return; DK.min = on; DK.tm = on ? 1 : 0; d.classList.toggle("min", !!on); dkKick(); }
function dkKick(ms) { if (ms) DK.pulse = Math.max(DK.pulse, performance.now() + ms); if (!DK.run) { DK.run = 1; DK.last = performance.now(); requestAnimationFrame(dkStep); } }
function dockPlace(d, i, animate) {
  const t = dkTabBounds(d, i); if (!t) return;
  DK.acl = t.l; DK.tl = t.l + (4 - t.l) * DK.m; DK.tr = DK.tl + t.bw;
  if (!animate || Motion.mode === "none" || DK.xr === 0) { DK.xl = DK.tl; DK.xr = DK.tr; DK.vl = DK.vr = 0; dkDraw(d); return; }
  dkKick(350);
}
function syncDock() {
  let d = $("#dock");
  if (!d) {
    d = document.createElement("nav"); d.id = "dock"; d.setAttribute("aria-label", T("Разделы"));
    d.innerHTML = `<div class="dg">` + DOCK.map(([k, t, p]) => `<button data-t="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg><span>${t}</span>${k === "hw" ? `<i class="dbadge"></i>` : ""}</button>`).join("") + `<b class="inn"></b><b class="rim"></b></div><i class="dsel"><span class="dlens"><span class="dli">${DOCK.map(([k, t, p]) => `<span class="dlb"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg><span>${t}</span></span>`).join("")}</span></span><b class="inn"></b><b class="rim"></b><b class="shn"></b></i><button class="dplus" aria-label="${T("Добавить домашку")}"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><b class="inn"></b><b class="rim"></b></button>`;
    document.body.appendChild(d);
    const g = d.querySelector(".dg"), sel = d.querySelector(".dsel");
    let drag = null, skip = 0;
    d.querySelector(".dplus").onclick = () => { Motion.vib(10); dkKick(500); view = "hw"; render(); scrollTo(0, 0); setTimeout(() => openHw(), 60); };
    d.querySelector(".dplus").addEventListener("pointerdown", () => dkKick(450));
    g.addEventListener("click", (e) => { if (skip) { skip = 0; return; } if (DK.min) { Motion.vib(8); dkMin(0); return; } const b = e.target.closest("button[data-t]"); if (!b) return; Motion.vib(8); goTab(b.dataset.t); });
    g.addEventListener("pointerdown", (e) => {
      if (!e.target.closest("button[data-t]") || DK.min) return;
      drag = { x0: e.clientX, moved: 0, l0: DK.xl };
      DK.press = 1; DK.tp = Motion.mode === "pro" ? 1.14 : 1; dkKick();
    });
    addEventListener("pointermove", (e) => {
      if (!drag) return; const dx = e.clientX - drag.x0; if (Math.abs(dx) > 4) drag.moved = 1; if (!drag.moved) return;
      const bw = sel.offsetWidth, hi = g.offsetWidth - bw - 4, raw = drag.l0 + dx, x = raw < 4 ? 4 - 22 * (1 - Math.exp((raw - 4) / 60)) : raw > hi ? hi + 22 * (1 - Math.exp(-(raw - hi) / 60)) : raw;
      DK.drag = 1; DK.tl = x; DK.tr = x + bw; dkKick();
    });
    const end = () => {
      if (!drag) return; const dr = drag; drag = null; DK.press = 0; DK.tp = 1; DK.drag = 0;
      if (dr.moved) {
        skip = 1; setTimeout(() => (skip = 0), 60);
        const btns = [...g.querySelectorAll("button[data-t]")], cxm = (DK.xl + DK.xr) / 2;
        let bi = 0, bd = 1e9; btns.forEach((b, i) => { const dd = Math.abs(b.offsetLeft + b.offsetWidth / 2 - cxm); if (dd < bd) { bd = dd; bi = i; } });
        Motion.vib(8);
        const k = DOCK[bi][0];
        if (k === "set") { dockPlace(d, dockIdx(), true); openSettings(); }
        else if (k === view) dockPlace(d, bi, true);
        else goTab(k);
      } else dockPlace(d, dockIdx(), true);
      dkKick();
    };
    addEventListener("pointerup", end); addEventListener("pointercancel", end);
    let ly = 0, sp = 0;
    addEventListener("scroll", () => { const y = scrollY; if (y > ly + 8 && y > 140) dkMin(1); else if (y < ly - 8 || y < 100) dkMin(0); ly = y; }, { passive: true });
    let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { dockPlace(d, dockIdx(), false); lgApply(); }, 120); });
    document.fonts && document.fonts.ready.then(() => { dockPlace(d, dockIdx(), false); lgApply(); });
  }
  const idx = dockIdx();
  d.querySelectorAll("button[data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === view));
  const bd = d.querySelector(".dbadge"); if (bd) bd.style.display = hwLeft() ? "block" : "none";
  dockPlace(d, idx, dockAt !== -1 && dockAt !== idx); dockAt = idx;
  if (!d.classList.contains("lg-on")) requestAnimationFrame(lgApply);
}

/* ---------- урок на весь экран ---------- */
let detOpen = null;
function openDetail(date, idx, from) {
  const all = lessonsOf(date, true), l = all.find((x) => x.idx === idx); if (!l) return;
  const s = sj(l.subj), nx = all.find((x) => x.idx > idx && !x.cancelled), today = iso(date) === iso(new Date());
  const m = new Date().getHours() * 60 + new Date().getMinutes();
  const cur = today && !l.cancelled && m >= l.start && m < l.end, past = today && m >= l.end;
  const status = l.cancelled ? T("Урок отменён") : cur ? T("Идёт · осталось {0} мин", l.end - m) : past ? T("Урок прошёл") : today ? T("Начнётся в {0}", fmt(l.start)) : "";
  const day = iso(date), tdy = iso(new Date());
  const hw = hwItems().filter((x) => x.subj === l.subj && (!x.due || x.due >= tdy || !hwl.done[x.id]) && (!x.due || x.due >= iso(addDays(new Date(), -7))));
  let d = $("#det"); if (!d) { d = document.createElement("div"); d.id = "det"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); document.body.appendChild(d); }
  d.innerHTML = `<button class="round dt-x" aria-label="${T("Закрыть")}">${'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'}</button>
   <div class="dt-hd" style="--c:${s.c}"><div class="dt-em" aria-hidden="true">${s.e}</div><div class="dt-lb">${T("Урок {0}", l.idx + 1)}${l.replaced ? T(" · замена") : ""}</div><h2>${esc(s.ru)}</h2>${status ? `<div class="dt-st">${status}</div>` : ""}${cur ? `<div class="bar dt-bar"><i style="width:${Math.round(((m - l.start) / (l.end - l.start)) * 100)}%"></i></div>` : ""}</div>
   <div class="dt-bd" style="--c:${s.c}">
    <div class="dt-kv dt-s"><div><small>${T("Время")}</small><b>${fmt(l.start)}–${fmt(l.end)}</b></div><div><small>${T("Кабинет")}</small><b>${l.room ? esc(l.room) : "—"}</b></div></div>
    <div class="cap dt-s">${T("Домашка по предмету")}</div>
    <div class="group dt-s">${hw.length ? hw.map((x) => { const done = !!hwl.done[x.id]; return `<div class="row dhrow ${done ? "hwdone" : ""}"><button class="chk ${done ? "on" : ""}" data-id="${x.id}" aria-label="${T("Выполнено")}"></button><div class="rn wrap"><b>${esc(x.body)}</b><span>${x.due ? T("на {0}", shortDate(x.due)) : T("без срока")}</span></div></div>`; }).join("") : `<div class="empty">${T("Ничего не задано")}</div>`}</div>
    ${nx ? `<div class="cap dt-s">${T("Дальше")}</div><div class="group dt-s"><div class="row"><div class="tm"><b>${fmt(nx.start)}</b>${fmt(nx.end)}</div><div class="tile" style="background:${sj(nx.subj).c}33">${sj(nx.subj).e}</div><div class="rn"><b>${esc(sj(nx.subj).ru)}</b><span>${nx.room ? T("каб. {0}", esc(nx.room)) : "&nbsp;"}</span></div></div></div>` : ""}
    ${canEdit() ? `<button class="btn ghost dt-s" id="dtEd">${T("Изменить урок")}</button>` : ""}
   </div>`;
  d.querySelectorAll(".dt-s").forEach((e, i) => e.style.setProperty("--i", i));
  d.querySelectorAll(".chk").forEach((b) => (b.onclick = () => { const id = b.dataset.id; toggleDone(id); b.classList.toggle("on", !!hwl.done[id]); b.closest(".row").classList.toggle("hwdone", !!hwl.done[id]); Motion.vib(hwl.done[id] ? [8, 30, 10] : 6); }));
  const close = (fast) => closeDetail(fast);
  d.querySelector(".dt-x").onclick = () => close();
  const ed = $("#dtEd"); if (ed) ed.onclick = () => { closeDetail(true); setTimeout(() => openLesson(date, idx), 30); };
  d.scrollTop = 0; d.classList.add("on"); document.body.classList.add("detopen");
  detOpen = { from, date, idx };
  Motion.detailIn(d, from);
  d.onkeydown = (e) => { if (e.key === "Escape") close(); };
  d.tabIndex = -1; d.focus({ preventScroll: true });
}
function closeDetail(fast) {
  const d = $("#det"); if (!d || !detOpen) return; const { from } = detOpen; detOpen = null;
  Motion.detailOut(d, from && from.isConnected ? from : null, () => { d.classList.remove("on", "in"); document.body.classList.remove("detopen"); d.style.transform = ""; d.style.borderRadius = ""; }, fast);
}
window.__closeDetail = () => closeDetail();
addEventListener("keydown", (e) => { if (e.key === "Escape" && detOpen && $("#sheet").hidden) closeDetail(); });

/* ---------- общий класс (Supabase) ---------- */
const SB = { url: "https://ahxztfhvodrbzvcvxpnk.supabase.co", key: "sb_publishable_jIqskKMXIc1Qk1WJ86h78w_P6EnanND" };
const CK = "ss_class_v1";
let cls = (() => { try { return JSON.parse(localStorage.getItem(CK)) || null; } catch { return null; } })();
const saveCls = () => { try { cls ? localStorage.setItem(CK, JSON.stringify(cls)) : localStorage.removeItem(CK); } catch {} };
const device = () => {
  let d = null; try { d = localStorage.getItem("ss_dev"); } catch {}
  if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); try { localStorage.setItem("ss_dev", d); } catch {} }
  return d;
};
const MSG = {
  bad_code: T("Неверный код класса"), banned: T("Создатель класса закрыл вам вход"), rate: T("Слишком много попыток, подождите минуту"),
  full: T("Достигнут лимит класса"), hw_forbidden: T("Это задание может править только автор или редактор"), not_editor: T("Править расписание могут создатель и редакторы"), bad_initials: T("Нужны ровно две буквы: первая буква имени и первая буква фамилии"),
  not_member: T("Вас нет в этом классе"), not_owner: T("Это может сделать только создатель"), bad_data: T("Неверные данные"),
  try_again: T("Не получилось, попробуйте ещё раз"), owner_cannot_leave: T("Создатель не может выйти из класса"),
};
const msgOf = (e) => (e.message === "offline" ? T("Нет интернета") : MSG[e.code] || T("Не получилось, попробуйте ещё раз"));

async function rpc(fn, args) {
  let r;
  try { r = await fetch(`${SB.url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SB.key, "Content-Type": "application/json" }, body: JSON.stringify(args) }); }
  catch { throw new Error("offline"); }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch {}
  if (!r.ok) { const e = new Error((j && j.message) || "http" + r.status); e.code = e.message; throw e; }
  return j;
}

/** Данные класса с сервера → в состояние страницы (расписание общее, замены пока не поддерживаются). */
function applyData(d) {
  const c = d.class;
  cls = { ...cls, code: c.code, owner: c.owner, editor: !!c.editor, initials: c.initials, homework: d.homework || [], at: Date.now() };
  const week = Array.isArray(c.week) ? c.week.slice(0, 6) : [];
  while (week.length < 6) week.push([]);
  const ov = (d.overrides || []).filter((o) => o && typeof o.week === "string" && Number.isInteger(o.day) && Number.isInteger(o.idx));
  st = { ...st, grade: c.grade, program: c.program, shift: c.shift, six: c.six, week, overrides: ov,
    bells: Array.isArray(c.bells) ? c.bells : [], custom: Array.isArray(c.custom) ? c.custom : [], setup: true };
  save(); saveCls(); pruneHw();
}
let syncing = false;
async function sync() {
  if (!cls || syncing) return;
  syncing = true;
  try { applyData(await rpc("get_class", { p_token: cls.token })); }
  catch (e) { if (e.code === "not_member") { cls = null; saveCls(); pruneHw(); } }   // нет сети — остаются сохранённые данные
  syncing = false; render();
}
const initialsOf = (v) => { const x = String(v || "").replace(/[^\p{L}]/gu, ""); return [...x].length === 2 ? x : ""; };
const shortDate = (iso_) => { if (!iso_) return ""; const d = new Date(iso_ + "T12:00:00"); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const ago = (t) => {
  const d = new Date(t), now = new Date(), mins = Math.round((now - d) / 6e4);
  if (mins < 2) return T("только что"); if (mins < 60) return mins + T(" мин назад");
  const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (iso(d) === iso(now)) return T("сегодня ") + hhmm; return `${d.getDate()} ${MON[d.getMonth()]}`;
};
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
const linkOf = () => `${location.origin}${location.pathname}?class=${cls.code}`;

/* ---------- окна ---------- */
function openSheet(build) {
  const el = $("#sheet"), origin = Motion.tapEl(), tok = (el._tok = (el._tok || 0) + 1);
  el.getAnimations().forEach((a) => a.cancel());
  let closed = false, first = true;
  const finish = () => { if (el._tok !== tok) return; el.hidden = true; el.innerHTML = ""; el.style.pointerEvents = ""; el.getAnimations().forEach((a) => a.cancel()); };
  const close = () => { if (closed) return; closed = true; document.removeEventListener("keydown", onKey); Motion.sheetOut(el, origin, finish); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  el.onclick = (e) => { if (e.target === el) close(); };
  document.addEventListener("keydown", onKey);
  const redraw = () => {
    const v = build(redraw, close);
    el.innerHTML = `<div class="panel" role="dialog" aria-modal="true" tabindex="-1" style="outline:none">${v.html}</div>`;
    if (!first) el.querySelector(".panel").style.animation = "none";   // при перерисовке окно не должно выезжать заново
    v.bind(el); Motion.plates(el);
  };
  redraw(); el.hidden = false; first = false; Motion.plates(el);
  el.querySelector(".panel").focus({ preventScroll: true });
  Motion.sheetIn(el, origin);
}

function openSettings() {
  const d = { grade: st.grade, program: st.program, shift: st.shift, six: st.six };
  openSheet((redraw, close) => ({
    html: `<h2>${T("Настройки")}</h2>` + themeBlock() + langBlock() + motionBlock() + (cls ? classBlock() : `<p class="hint">${T("Расписание создаётся по классу и программе. Потом его можно поправить.")}</p>
      <div class="fld"><span class="l">${T("Класс")}</span><div class="grades">${[5,6,7,8,9,10,11].map((g) => `<button data-g="${g}" class="${d.grade === g ? "on" : ""}">${g}</button>`).join("")}</div></div>
      <div class="fld"><span class="l">${T("Программа")}</span><div class="seg" data-k="pg"><button data-p="kz" class="${d.program === "kz" ? "on" : ""}">${T("Казахстан")}</button><button data-p="ru" class="${d.program === "ru" ? "on" : ""}">${T("Россия")}</button></div></div>
      <div class="fld"><span class="l">${T("Смена")}</span><div class="seg" data-k="sh"><button data-s="1" class="${d.shift === 1 ? "on" : ""}">${T("1 смена")}</button><button data-s="2" class="${d.shift === 2 ? "on" : ""}">${T("2 смена")}</button></div></div>
      <div class="sw"><span>${T("Учёба по субботам")}</span><button class="tg ${d.six ? "on" : ""}" id="six" role="switch" aria-checked="${d.six}" aria-label="${T("Учёба по субботам")}"></button></div>
      <button class="btn" id="ok">${T("Применить и создать расписание")}</button>
      ${editBlock()}
      <div class="cap sheetcap">${T("Общий класс")}</div>
      <p class="hint">${T("Создайте класс, чтобы друзья видели то же расписание и общую домашку, или войдите по коду.")}</p>
      <button class="btn" id="mk">${T("Создать класс")}</button><button class="btn ghost" id="jn">${T("Войти по коду")}</button>`)
      + `<button class="btn ghost" id="no">${T("Закрыть")}</button>`,
    bind(el) {
      el.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { d.grade = +b.dataset.g; redraw(); }));
      el.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { d.program = b.dataset.p; redraw(); }));
      el.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { d.shift = +b.dataset.s; redraw(); }));
      el.querySelectorAll("[data-mo]").forEach((b) => (b.onclick = () => { Motion.set(b.dataset.mo); redraw(); render(); }));
      el.querySelectorAll("[data-lg]").forEach((b) => (b.onclick = () => { const [k, v] = b.dataset.lg.split(":"); if ((k === "ui" ? LANG.ui : LANG.ls) !== v) LANG.set(k, v); }));
      el.querySelectorAll("[data-th]").forEach((b) => (b.onclick = () => { window.setTheme(b.dataset.th); redraw(); }));
      const six = el.querySelector("#six"); if (six) six.onclick = () => { d.six = !d.six; redraw(); };
      const ok = el.querySelector("#ok"); if (ok) ok.onclick = () => { st = { ...fresh(d.grade, d.program, d.shift, d.six), setup: true }; save(); close(); render(); };
      el.querySelector("#no").onclick = close;
      const mk = el.querySelector("#mk"); if (mk) mk.onclick = () => { close(); openCreate(d); };
      const jn = el.querySelector("#jn"); if (jn) jn.onclick = () => { close(); openJoin(""); };
      bindClass(el, redraw, close);
    },
  }));
}

const MO_NOTE = { pro: T("Жидкость, пружины, блики и мелкие эффекты. Самый живой вид."), basic: T("Простые нажатия и короткие плавные переходы."), none: T("Ничего не двигается, только мягкое появление.") };
function motionBlock() {
  const m = Motion.mode;
  return `<div class="fld" style="margin-bottom:16px"><span class="l">${T("Анимации")}</span><div class="seg" data-k="mo">${[["pro", T("Фирменные")], ["basic", T("Базовые")], ["none", T("Без анимаций")]].map(([v, t]) => `<button data-mo="${v}" class="${m === v ? "on" : ""}">${t}</button>`).join("")}</div>
    <p class="hint" style="margin:8px 4px 0">${MO_NOTE[m]}${Motion.reduce && m !== "none" ? T(" В системе включено «уменьшить движение», но вы выбрали это сами.") : ""}${Motion.lite && m === "pro" ? T(" Устройство не успевало рисовать, поэтому часть эффектов отключена. Чтобы вернуть всё, выберите режим заново.") : ""}</p></div>`;
}
function langBlock() {
  const mk = (kind, cur) => `<div class="seg" data-k="lg${kind}">${LANG.list.map(([v, n]) => `<button data-lg="${kind}:${v}" class="${cur === v ? "on" : ""}">${n}</button>`).join("")}</div>`;
  return `<div class="fld" style="margin-bottom:16px"><span class="l">${T("Язык интерфейса")}</span>${mk("ui", LANG.ui)}</div>
    <div class="fld" style="margin-bottom:16px"><span class="l">${T("Язык предметов")}</span>${mk("ls", LANG.ls)}</div>`;
}
function themeBlock() {
  const p = window.themePref ? window.themePref() : "system";
  return `<div class="fld" style="margin-bottom:16px"><span class="l">${T("Тема")}</span><div class="seg" data-k="th">${[["system", T("Системная")], ["dark", T("Тёмная")], ["light", T("Светлая")]].map(([v, t]) => `<button data-th="${v}" class="${p === v ? "on" : ""}">${t}</button>`).join("")}</div></div>`;
}

function classBlock() {
  return `<div class="cap sheetcap" style="padding-top:14px">${T("Ваш класс")}</div>
    <div class="codebox"><div class="code">${esc(cls.code || "…")}</div><div class="who">${T("Вы: ")}${esc(cls.initials || "")}${cls.owner ? T(" · создатель") : ""}</div></div>
    <div class="two"><button class="btn ghost" id="cpc">${T("Скопировать код")}</button><button class="btn ghost" id="cpl">${T("Скопировать ссылку")}</button></div>
    <p class="hint">${T("Класс виден всем, у кого есть код. Не отправляйте его посторонним.")}</p>
    ${cls.owner ? `<button class="btn ghost" id="mem">${T("Участники и доступ")}</button>` : `<button class="btn ghost danger" id="lv">${T("Выйти из класса")}</button>`}
    ${canEdit() ? editBlock() : `<p class="hint">${T("Расписание класса правят создатель и редакторы.")}</p>`}`;
}
function editBlock() {
  return `<div class="cap sheetcap">${T("Расписание")}</div><div class="two"><button class="btn ghost" id="bl">${T("Время звонков")}</button><button class="btn ghost" id="cu">${T("Свои предметы")}</button></div>`;
}
function bindClass(el, redraw, close) {
  const bl = el.querySelector("#bl"); if (bl) bl.onclick = () => { close(); openBells(); };
  const cu = el.querySelector("#cu"); if (cu) cu.onclick = () => { close(); openCustom(); };
  if (!cls) return;
  const flash = async (btn, text) => { const o = btn.textContent; btn.textContent = text; setTimeout(() => (btn.textContent = o), 1400); };
  const c1 = el.querySelector("#cpc"); if (c1) c1.onclick = async () => flash(c1, (await copyText(cls.code)) ? T("Скопировано") : T("Выделите и скопируйте"));
  const c2 = el.querySelector("#cpl"); if (c2) c2.onclick = async () => flash(c2, (await copyText(linkOf())) ? T("Скопировано") : T("Не получилось"));
  const mem = el.querySelector("#mem"); if (mem) mem.onclick = () => { close(); openMembers(); };
  const lv = el.querySelector("#lv");
  if (lv) lv.onclick = () => {
    if (lv.dataset.sure !== "1") { lv.dataset.sure = "1"; lv.textContent = T("Точно выйти?"); return; }
    rpc("leave_class", { p_token: cls.token }).catch(() => {}); cls = null; saveCls(); pruneHw(); close(); render();
  };
}

function openCreate(d) {
  let err = "", busy = false, val = "";
  openSheet((redraw, close) => ({
    html: `<h2>${T("Создать класс")}</h2><p class="hint">${T("Расписание берётся из ваших настроек: {0} класс, {1}, {2} смена{3}.", d.grade, d.program === "kz" ? T("Казахстан") : T("Россия"), d.shift, d.six ? T(", с субботой") : "")} ${T("Друзья смогут его читать и записывать домашку.")}</p>
      <div class="fld"><label for="ini">${T("Ваши инициалы: первая буква имени и первая буква фамилии")}</label>
      <input id="ini" class="inp" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="${T("Например, АК")}" value="${esc(val)}"></div>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="go" ${busy ? "disabled" : ""}>${busy ? T("Создаю…") : T("Создать класс")}</button><button class="btn ghost" id="no">${T("Отмена")}</button>`,
    bind(el) {
      const inp = el.querySelector("#ini"); inp.oninput = () => (val = inp.value);
      el.querySelector("#no").onclick = close;
      el.querySelector("#go").onclick = async () => {
        const ini = initialsOf(val); if (!ini) { err = MSG.bad_initials; redraw(); return; }
        busy = true; err = ""; redraw();
        try {
          const r = await rpc("create_class", { p_initials: ini, p_device: device(), p_grade: st.grade, p_program: st.program, p_shift: st.shift, p_six: st.six, p_week: st.week, p_bells: bellsFor(), p_custom: st.custom || [] });
          cls = { token: r.token }; applyData({ class: r.class, homework: [] }); close(); render(); openSettings();
        } catch (e) { busy = false; err = msgOf(e); redraw(); }
      };
      if (!busy) inp.focus();
    },
  }));
}

function openJoin(code0) {
  let err = "", busy = false, code = code0, val = "";
  openSheet((redraw, close) => ({
    html: `<h2>${T("Войти в класс")}</h2><p class="hint">${T("Код вам даёт тот, кто создал класс.")}</p>
      <div class="fld"><label for="cd">${T("Код класса")}</label><input id="cd" class="inp mono" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="K7M2-9QXA" value="${esc(code)}"></div>
      <div class="fld"><label for="ini">${T("Ваши инициалы: первая буква имени и первая буква фамилии")}</label><input id="ini" class="inp" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="${T("Например, БС")}" value="${esc(val)}"></div>
      <p class="hint">${T("Создатель класса видит инициалы и время входа участников.")}</p>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="go" ${busy ? "disabled" : ""}>${busy ? T("Вхожу…") : T("Войти")}</button><button class="btn ghost" id="no">${T("Отмена")}</button>`,
    bind(el) {
      const cd = el.querySelector("#cd"), inp = el.querySelector("#ini");
      cd.oninput = () => (code = cd.value); inp.oninput = () => (val = inp.value);
      el.querySelector("#no").onclick = close;
      el.querySelector("#go").onclick = async () => {
        const ini = initialsOf(val); if (!ini) { err = MSG.bad_initials; redraw(); return; }
        busy = true; err = ""; redraw();
        try {
          const r = await rpc("join_class", { p_code: code, p_initials: ini, p_device: device() });
          cls = { token: r.token }; applyData({ class: r.class, homework: [] }); close(); render(); sync();
        } catch (e) { busy = false; err = msgOf(e); redraw(); }
      };
      (code ? inp : cd).focus();
    },
  }));
}

function openMembers() {
  let list = null, err = "", newCode = "";
  const load = async (redraw) => { try { list = await rpc("list_members", { p_token: cls.token }); err = ""; } catch (e) { err = msgOf(e); } redraw(); };
  openSheet((redraw, close) => {
    if (list === null && !err) load(redraw);
    return {
      html: `<h2>${T("Участники")}</h2><p class="hint">${T("Код: ")}<b class="mono">${esc(cls.code)}</b>${T(". Редакторы могут менять расписание и ставить замены. Удалённый человек не сможет войти снова с этого устройства. Чтобы закрыть вход полностью, смените код.")}</p>
        ${err ? `<p class="err">${esc(err)}</p>` : ""}
        <div class="group mem">${list === null ? `<div class="empty">${T("Загружаю…")}</div>` : list.map((m) => `<div class="row"><div class="rn"><b>${esc(m.initials)}${m.owner ? T(" · создатель") : ""}</b><span>${T("вошёл {0} · был {1}", ago(m.joined), ago(m.seen))}</span></div>${m.owner ? "" : `<div class="acts"><button class="small" data-e="${m.id}" data-on="${m.editor ? 0 : 1}">${m.editor ? T("Редактор ✓") : T("Сделать редактором")}</button><button class="small danger" data-k="${m.id}">${T("Удалить")}</button></div>`}</div>`).join("")}</div>
        ${newCode ? `<p class="hint">${T("Новый код: ")}<b class="mono">${esc(newCode)}</b></p>` : ""}
        <button class="btn ghost" id="cc">${T("Сменить код")}</button><button class="btn ghost" id="no">${T("Закрыть")}</button>`,
      bind(el) {
        el.querySelector("#no").onclick = close;
        el.querySelectorAll("[data-k]").forEach((b) => (b.onclick = async () => {
          if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = T("Точно?"); return; }
          try { await rpc("kick_member", { p_token: cls.token, p_member: b.dataset.k }); } catch (e) { err = msgOf(e); }
          list = null; load(redraw);
        }));
        el.querySelectorAll("[data-e]").forEach((b) => (b.onclick = async () => {
          b.disabled = true;
          try { await rpc("set_editor", { p_token: cls.token, p_member: b.dataset.e, p_on: b.dataset.on === "1" }); } catch (e) { err = msgOf(e); }
          list = null; load(redraw);
        }));
        const cc = el.querySelector("#cc");
        cc.onclick = async () => {
          if (cc.dataset.sure !== "1") { cc.dataset.sure = "1"; cc.textContent = T("Старый код перестанет работать. Сменить?"); return; }
          try { newCode = await rpc("change_code", { p_token: cls.token }); cls.code = newCode; saveCls(); err = ""; } catch (e) { err = msgOf(e); }
          redraw();
        };
      },
    };
  });
}

/* ---------- правка расписания ---------- */
/** Сохранить постоянное расписание: в классе — на сервер, без класса — только здесь. */
async function applySchedule(week, bells, custom) {
  if (cls) { await rpc("save_schedule", { p_token: cls.token, p_week: week, p_bells: bells, p_custom: custom }); await sync(); }
  else { st = { ...st, week, bells, custom }; save(); render(); }
}
/** Замена на неделю: subj === undefined — убрать замену, null — отменить урок, строка — заменить. */
async function applyOverride(wk, day, idx, subj, room) {
  if (cls) {
    if (subj === undefined) await rpc("clear_override", { p_token: cls.token, p_week: wk, p_day: day, p_idx: idx });
    else await rpc("set_override", { p_token: cls.token, p_week: wk, p_day: day, p_idx: idx, p_subj: subj, p_room: room || "" });
    await sync();
  } else {
    const rest = st.overrides.filter((o) => !(o.week === wk && o.day === day && o.idx === idx));
    st = { ...st, overrides: subj === undefined ? rest : [...rest, { week: wk, day, idx, lesson: subj === null ? null : { subj, room: room || "" } }] };
    save(); render();
  }
}
const copyWeek = () => st.week.map((d) => d.map((l) => ({ ...l })));
const subjOptions = (extra) => {
  const ids = [...((PROG[st.program] || PROG.kz)[st.grade] || []), ...(st.custom || []).map((c) => c.id)];
  if (extra && !ids.includes(extra)) ids.unshift(extra);
  return [...new Set(ids)].filter((id) => BY[id]);
};

function openLesson(date, idx) {
  const dow = (date.getDay() + 6) % 7, wk = iso(mondayOf(date));
  const base = (st.week[dow] || [])[idx] || null;
  const ov = st.overrides.find((o) => o.week === wk && o.day === dow && o.idx === idx) || null;
  const cur = ov ? ov.lesson : base;
  let mode = base ? "week" : "perm";                        // новый урок можно добавить только в постоянное расписание
  let subj = (cur && cur.subj) || (base && base.subj) || subjOptions()[0], room = cur ? cur.room || "" : (BY[subj] || {}).r || "";
  let err = "", busy = false;
  const dtitle = `${DOW[dow]}, ${date.getDate()} ${MON[date.getMonth()]}`;
  const run = (fn) => async () => { busy = true; err = ""; redraw0(); try { await fn(); close0(); } catch (e) { busy = false; err = msgOf(e); redraw0(); } };
  let redraw0, close0;
  openSheet((redraw, close) => {
    redraw0 = redraw; close0 = close;
    const opts = subjOptions(subj).map((id) => `<option value="${id}" ${id === subj ? "selected" : ""}>${BY[id].e} ${esc(BY[id].ru)}</option>`).join("");
    const wkBtns = mode === "week" ? `
      ${cur ? `<button class="btn" id="sv" ${busy ? "disabled" : ""}>${T("Заменить на эту неделю")}</button>` : ""}
      ${!cur && ov ? `<button class="btn" id="sv" ${busy ? "disabled" : ""}>${T("Вернуть урок на эту неделю")}</button>` : ""}
      ${cur ? `<button class="btn ghost danger" id="cx" ${busy ? "disabled" : ""}>${T("Отменить урок на эту неделю")}</button>` : ""}
      ${ov ? `<button class="btn ghost" id="rs" ${busy ? "disabled" : ""}>${T("Вернуть как в расписании")}</button>` : ""}` : `
      <button class="btn" id="sv" ${busy ? "disabled" : ""}>${base ? T("Сохранить в расписании") : T("Добавить урок")}</button>
      ${base ? `<button class="btn ghost danger" id="rm" ${busy ? "disabled" : ""}>${T("Убрать урок из расписания")}</button>` : ""}`;
    return {
      html: `<h2>${T("Урок {0}", idx + 1)}</h2><p class="hint">${dtitle}${ov ? (ov.lesson ? T(" · на эту неделю заменён") : T(" · на эту неделю отменён")) : ""}</p>
        ${base ? `<div class="seg" data-k="lm"><button data-m="week" class="${mode === "week" ? "on" : ""}">${T("Только эта неделя")}</button><button data-m="perm" class="${mode === "perm" ? "on" : ""}">${T("Каждую неделю")}</button></div>` : ""}
        ${mode === "week" && !cur ? "" : `<div class="fld"><label for="sj">${T("Предмет")}</label><select id="sj" class="inp">${opts}</select></div>
        <div class="fld"><label for="rmt">${T("Кабинет")}</label><input id="rmt" class="inp" maxlength="20" autocomplete="off" value="${esc(room)}"></div>`}
        ${err ? `<p class="err">${esc(err)}</p>` : ""}${wkBtns}<button class="btn ghost" id="no">${T("Закрыть")}</button>`,
      bind(el) {
        el.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { mode = b.dataset.m; redraw(); }));
        const sjE = el.querySelector("#sj"), rmE = el.querySelector("#rmt");
        if (sjE) sjE.onchange = () => { subj = sjE.value; room = (BY[subj] || {}).r || ""; rmE.value = room; };
        if (rmE) rmE.oninput = () => (room = rmE.value.trim().slice(0, 20));
        el.querySelector("#no").onclick = close;
        const sv = el.querySelector("#sv"), cx = el.querySelector("#cx"), rs = el.querySelector("#rs"), rm = el.querySelector("#rm");
        if (sv) sv.onclick = run(async () => {
          if (mode === "week") { await applyOverride(wk, dow, idx, subj, room); return; }
          const w = copyWeek(); while (w.length < 6) w.push([]);
          if (idx > w[dow].length) throw Object.assign(new Error("bad"), { code: "bad_data" });
          w[dow][idx] = { subj, room }; await applySchedule(w, bellsFor(), st.custom || []);
        });
        if (cx) cx.onclick = run(() => applyOverride(wk, dow, idx, null, ""));
        if (rs) rs.onclick = run(() => applyOverride(wk, dow, idx, undefined));
        if (rm) rm.onclick = run(async () => { const w = copyWeek(); w[dow].splice(idx, 1); await applySchedule(w, bellsFor(), st.custom || []); });
      },
    };
  });
}

const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const toMin = (v) => { const p = /^(\d{1,2}):(\d{2})$/.exec(v || ""); return p ? +p[1] * 60 + +p[2] : null; };

function openBells() {
  let b = bellsFor().map((x) => ({ ...x })), err = "", busy = false;
  openSheet((redraw, close) => ({
    html: `<h2>${T("Время звонков")}</h2><p class="hint">${T("{0} смена. Изменения увидит весь класс.", st.shift)}</p>
      <div class="group mem">${b.map((x, i) => `<div class="row bellrow"><span class="num" style="width:22px;text-align:left">${i + 1}</span>
        <input class="inp tin" type="time" data-s="${i}" value="${hhmm(x.start)}"><span class="dash">–</span><input class="inp tin" type="time" data-e="${i}" value="${hhmm(x.end)}"></div>`).join("")}</div>
      <div class="two"><button class="btn ghost" id="ad" ${b.length >= 12 ? "disabled" : ""}>${T("+ Урок")}</button><button class="btn ghost" id="dl" ${b.length <= 1 ? "disabled" : ""}>${T("− Последний")}</button></div>
      <button class="btn ghost" id="df">${T("Сбросить на обычные звонки")}</button>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="sv" ${busy ? "disabled" : ""}>${busy ? T("Сохраняю…") : T("Сохранить")}</button><button class="btn ghost" id="no">${T("Отмена")}</button>`,
    bind(el) {
      el.querySelectorAll("[data-s]").forEach((i) => (i.onchange = () => { const v = toMin(i.value); if (v !== null) b[+i.dataset.s].start = v; }));
      el.querySelectorAll("[data-e]").forEach((i) => (i.onchange = () => { const v = toMin(i.value); if (v !== null) b[+i.dataset.e].end = v; }));
      el.querySelector("#ad").onclick = () => { const l = b[b.length - 1]; const s0 = Math.min(l.end + 10, 1380); b.push({ start: s0, end: Math.min(s0 + 45, 1439) }); redraw(); };
      el.querySelector("#dl").onclick = () => { b.pop(); redraw(); };
      el.querySelector("#df").onclick = () => { b = bellsOf(st.shift).map((x) => ({ ...x })); redraw(); };
      el.querySelector("#no").onclick = close;
      el.querySelector("#sv").onclick = async () => {
        if (b.some((x, i) => x.end <= x.start || (i && x.start < b[i - 1].end))) { err = T("Каждый урок должен кончаться позже начала и идти после предыдущего"); redraw(); return; }
        busy = true; err = ""; redraw();
        try { await applySchedule(st.week, b, st.custom || []); close(); } catch (e) { busy = false; err = msgOf(e); redraw(); }
      };
    },
  }));
}

const PALETTE = ["#FF9F0A", "#FF453A", "#FF375F", "#BF5AF2", "#5E5CE6", "#0A84FF", "#32ADE6", "#30B0C7", "#30D158", "#8E8E93"];
function openCustom() {
  let name = "", emo = "📘", color = PALETTE[0], room = "", err = "", busy = false;
  const used = (id) => st.week.some((d) => d.some((l) => l.subj === id)) || st.overrides.some((o) => o.lesson && o.lesson.subj === id);
  openSheet((redraw, close) => ({
    html: `<h2>${T("Свои предметы")}</h2><p class="hint">${T("Предмет, которого нет в списке. Он появится у всех в классе.")}</p>
      <div class="group mem">${(st.custom || []).length ? st.custom.map((c) => `<div class="row"><div class="tile" style="background:${c.c}33">${esc(c.e)}</div><div class="rn"><b>${esc(c.ru)}</b><span>${c.r ? T("каб. {0}", esc(c.r)) : "&nbsp;"}</span></div><button class="small danger" data-x="${esc(c.id)}">${T("Удалить")}</button></div>`).join("") : `<div class="empty">${T("Пока нет своих предметов")}</div>`}</div>
      <div class="cap sheetcap">${T("Новый предмет")}</div>
      <div class="fld"><label for="nm">${T("Название")}</label><input id="nm" class="inp" maxlength="40" autocomplete="off" value="${esc(name)}"></div>
      <div class="two"><div class="fld"><label for="em">${T("Эмодзи")}</label><input id="em" class="inp" maxlength="4" autocomplete="off" value="${esc(emo)}"></div>
      <div class="fld"><label for="rr">${T("Кабинет")}</label><input id="rr" class="inp" maxlength="20" autocomplete="off" value="${esc(room)}"></div></div>
      <div class="fld"><span class="l">${T("Цвет")}</span><div class="sw10">${PALETTE.map((c) => `<button data-c="${c}" class="dotc ${c === color ? "on" : ""}" style="background:${c}" aria-label="${c}"></button>`).join("")}</div></div>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="ad" ${busy ? "disabled" : ""}>${T("Добавить предмет")}</button><button class="btn ghost" id="no">${T("Закрыть")}</button>`,
    bind(el) {
      const nm = el.querySelector("#nm"), em = el.querySelector("#em"), rr = el.querySelector("#rr");
      nm.oninput = () => (name = nm.value); em.oninput = () => (emo = em.value); rr.oninput = () => (room = rr.value);
      el.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { color = b.dataset.c; redraw(); }));
      el.querySelector("#no").onclick = close;
      el.querySelectorAll("[data-x]").forEach((b) => (b.onclick = async () => {
        const id = b.dataset.x;
        if (used(id)) { err = T("Этот предмет стоит в расписании. Сначала уберите его оттуда."); redraw(); return; }
        busy = true; try { await applySchedule(st.week, bellsFor(), st.custom.filter((c) => c.id !== id)); err = ""; } catch (e) { err = msgOf(e); } busy = false; redraw();
      }));
      el.querySelector("#ad").onclick = async () => {
        const n = name.trim();
        if (!n) { err = T("Напишите название"); redraw(); return; }
        if ((st.custom || []).length >= 40) { err = T("Слишком много своих предметов"); redraw(); return; }
        const id = "c_" + Math.random().toString(36).slice(2, 8);
        busy = true; err = "";
        try { await applySchedule(st.week, bellsFor(), [...(st.custom || []), { id, ru: n.slice(0, 40), e: ([...emo.trim()].slice(0, 2).join("") || "📘"), c: color, r: room.trim().slice(0, 20) }]); name = ""; emo = "📘"; room = ""; }
        catch (e) { err = msgOf(e); }
        busy = false; redraw();
      };
    },
  }));
}

/* ---------- домашка ---------- */
function nextLessonDate(subj) {
  for (let i = 1; i <= 14; i++) { const d = addDays(new Date(), i); if (lessonsOf(d).some((l) => l.subj === subj)) return iso(d); }
  return iso(addDays(new Date(), 1));
}
/* личное и «выполнено» живут только в этом браузере; общие задания приходят с сервера */
const HK = "ss_hw_v1", PK = "ss_hwph_v1";
let hwl = (() => { try { const j = JSON.parse(localStorage.getItem(HK)) || {}; return { mine: j.mine || [], done: j.done || {} }; } catch { return { mine: [], done: {} }; } })();
let hph = (() => { try { return JSON.parse(localStorage.getItem(PK)) || {}; } catch { return {}; } })();
const saveHw = () => { try { localStorage.setItem(HK, JSON.stringify(hwl)); } catch {} };
const savePh = () => { try { localStorage.setItem(PK, JSON.stringify(hph)); return true; } catch { return false; } };
let hwFilter = "all", hwScope = "class";
/** убрать отметки и фото заданий, которых больше нет (удалили или вы вышли из класса) */
function pruneHw() {
  const ids = new Set([...hwl.mine.map((x) => x.id), ...((cls && cls.homework) || []).map((x) => x.id)]);
  let a = false, b = false;
  for (const k of Object.keys(hwl.done)) if (!ids.has(k)) { delete hwl.done[k]; a = true; }
  for (const k of Object.keys(hph)) if (!ids.has(k)) { delete hph[k]; b = true; }
  if (a) saveHw(); if (b) savePh();
}
function hwItems() {
  const shared = ((cls && cls.homework) || []).map((x) => ({ ...x, kind: "class", can: !!(x.mine || cls.owner || cls.editor) }));
  return [...hwl.mine.map((x) => ({ ...x, kind: "me", can: true })), ...shared];
}
function toggleDone(id) { if (hwl.done[id]) delete hwl.done[id]; else hwl.done[id] = 1; saveHw(); render(); }
function hwHtml() {
  const today = iso(new Date()), weekAgo = iso(addDays(new Date(), -7));
  const f = cls ? hwFilter : "me";
  const items = hwItems().filter((x) => (f === "all" || f === x.kind) && (!x.due || x.due >= today || (!hwl.done[x.id] && x.due >= weekAgo)))
    .sort((a, b) => !!hwl.done[a.id] - !!hwl.done[b.id] || (a.due || "9999").localeCompare(b.due || "9999") || String(b.at).localeCompare(String(a.at)));
  let h = `<div class="cap capbtn"><span>${T("Домашка")}</span><button class="small" id="hwadd">${T("+ Добавить")}</button></div>`;
  if (cls) h += `<div class="seg hwseg" data-k="hwf" role="tablist">${[["all", T("Всё")], ["me", T("Личное")], ["class", T("Класс")]].map(([k, t]) => `<button data-f="${k}" class="${f === k ? "on" : ""}" role="tab">${t}</button>`).join("")}</div>`;
  h += `<div class="group" style="${cls ? "margin-top:10px" : ""}">`;
  if (!items.length) h += `<div class="empty">${f === "class" ? T("Общих заданий пока нет") : T("Пока ничего не записано")}</div>`;
  items.forEach((x) => {
    const s = x.subj ? BY[x.subj] || { ru: x.subj, e: "📘", c: "#8E8E93" } : { ru: T("Заметка"), e: "📝", c: "#8E8E93" };
    const done = !!hwl.done[x.id], late = x.due && x.due < today && !done, np = (hph[x.id] || []).length;
    const who = x.kind === "class" ? `👥 ${esc(x.author || T("класс"))}` : T("Личное");
    h += `<div class="row hwrow ${done ? "hwdone" : ""}" data-id="${x.id}" data-k="${x.kind}"><button class="chk ${done ? "on" : ""}" data-id="${x.id}" aria-label="${done ? T("Снять отметку") : T("Выполнено")}"></button>
      <div class="tile" style="background:${s.c}33">${s.e}</div><div class="rn wrap"><b>${esc(s.ru)}${x.due ? `<em>${T(" · на {0}", shortDate(x.due))}</em>` : ""}${late ? `<em class="late">${T(" · просрочено")}</em>` : ""}</b><span>${esc(x.body)}</span><small>${who}${np ? ` · 📷 ${np}` : ""}</small></div></div>`;
  });
  h += "</div>";
  if (!cls) h += `<p class="note">${T("Задания видите только вы. ")}<button class="link" id="hwcfg" style="padding:0">${T("Создайте класс или войдите по коду")}</button>${T(", и домашку можно будет вести вместе.")}</p>`;
  return h;
}
function bindHw() {
  const add = $("#hwadd"); if (add) add.onclick = () => openHw();
  const cfg = $("#hwcfg"); if (cfg) cfg.onclick = openSettings;
  document.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { hwFilter = b.dataset.f; render(); }));
  const byId = (id) => hwItems().find((x) => x.id === id);
  let swiped = 0;
  document.querySelectorAll(".chk").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleDone(b.dataset.id); }));
  document.querySelectorAll(".hwrow").forEach((row) => {
    row.onclick = () => { if (Date.now() - swiped < 400) return; const it = byId(row.dataset.id); if (it) openHw(it); };
    let x0 = 0, y0 = 0, dx = 0, on = false;
    row.addEventListener("touchstart", (e) => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; on = true; }, { passive: true });
    row.addEventListener("touchmove", (e) => {
      if (!on) return; const t = e.touches[0]; dx = t.clientX - x0;
      if (Math.abs(t.clientY - y0) > Math.abs(dx)) { on = false; row.style.transform = ""; return; }
      row.style.transform = dx < 0 ? `translateX(${Math.max(dx, -120)}px)` : "";
    }, { passive: true });
    row.addEventListener("touchend", () => {
      row.style.transform = "";
      if (on && dx < -90) { swiped = Date.now(); toggleDone(row.dataset.id); }
      on = false;
    });
  });
}
const MAXPH = 3;
function shrink(file) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.6));
    };
    im.onerror = () => { URL.revokeObjectURL(u); no(); }; im.src = u;
  });
}
/** item не задан — новое задание, иначе правка/просмотр */
function openHw(item) {
  const edit = !!item, ro = edit && !item.can;
  const subjs = [...new Set(st.week.flat().map((l) => l.subj))].filter((id) => BY[id]);
  if (edit && item.subj && BY[item.subj] && !subjs.includes(item.subj)) subjs.push(item.subj);
  let scope = edit ? item.kind : cls ? hwScope : "me";
  let subj = edit ? item.subj : subjs[0] || "", body = edit ? item.body : "";
  let due = edit ? item.due || "" : subj ? nextLessonDate(subj) : iso(addDays(new Date(), 1));
  let ph = edit ? [...(hph[item.id] || [])] : [], err = "", busy = false, big = -1, sure = false;
  openSheet((redraw, close) => ({
    html: `<h2>${edit ? (ro ? T("Задание класса") : T("Править задание")) : T("Новая домашка")}</h2>
      ${!edit && cls ? `<div class="seg" data-k="hws" style="margin-top:14px">${[["me", T("Только мне")], ["class", T("Всему классу")]].map(([k, t]) => `<button data-sc="${k}" class="${scope === k ? "on" : ""}">${t}</button>`).join("")}</div>` : ""}
      <div class="fld"><label for="sj">${T("Предмет")}</label><select id="sj" class="inp" ${ro ? "disabled" : ""}>${scope === "me" ? `<option value="" ${!subj ? "selected" : ""}>${T("📝 Без предмета (заметка)")}</option>` : ""}${subjs.map((id) => `<option value="${id}" ${id === subj ? "selected" : ""}>${BY[id].e} ${esc(BY[id].ru)}</option>`).join("")}</select></div>
      <div class="fld"><label for="bd">${T("Что задали")}</label><textarea id="bd" class="inp" rows="3" maxlength="500" ${ro ? "disabled" : ""} placeholder="${T("Например, № 123, 124, стр. 45")}">${esc(body)}</textarea></div>
      <div class="fld"><label for="du">${T("На какую дату")}</label><input id="du" class="inp" type="date" value="${due}" ${ro ? "disabled" : ""}></div>
      <div class="fld"><span class="l">${T("Фото ({0}/{1})", ph.length, MAXPH)}</span><div class="phs">${ph.map((u, i) => `<div class="ph"><img src="${u}" data-big="${i}" alt="${T("Фото {0}", i + 1)}"><button class="phx" data-rm="${i}" aria-label="${T("Убрать фото")}">✕</button></div>`).join("")}${ph.length < MAXPH ? `<button class="ph add" id="pa" aria-label="${T("Добавить фото")}">＋</button>` : ""}</div>
        <input id="pf" type="file" accept="image/*" multiple hidden></div>
      <p class="hint">${ro ? T("Править это задание может его автор или редактор класса. ") : scope === "class" ? T("Текст увидят все в классе, подпись: {0}. ", esc(cls.initials || "")) : T("Это задание видите только вы. ")}${T("Фото хранятся только на этом устройстве, одноклассникам они не видны.")}</p>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="go" ${busy ? "disabled" : ""}>${busy ? T("Сохраняю…") : edit ? T("Сохранить") : T("Записать")}</button>
      ${edit && !ro ? `<button class="btn ghost ${sure ? "danger" : ""}" id="del" ${busy ? "disabled" : ""}>${sure ? T("Точно удалить?") : T("Удалить")}</button>` : ""}<button class="btn ghost" id="no">${edit ? T("Закрыть") : T("Отмена")}</button>
      ${big >= 0 ? `<div class="phbig" id="pb"><img src="${ph[big]}" alt="${T("Фото")}"></div>` : ""}`,
    bind(el) {
      const sj = el.querySelector("#sj"), bd = el.querySelector("#bd"), du = el.querySelector("#du");
      el.querySelectorAll("[data-sc]").forEach((b) => (b.onclick = () => { scope = b.dataset.sc; hwScope = scope; if (scope === "class" && !subj) { subj = subjs[0] || ""; due = subj ? nextLessonDate(subj) : due; } redraw(); }));
      sj.onchange = () => { subj = sj.value; if (!edit || due === "") due = subj ? nextLessonDate(subj) : due; du.value = due; };
      bd.oninput = () => (body = bd.value); du.onchange = () => (due = du.value);
      el.querySelector("#no").onclick = close;
      const pa = el.querySelector("#pa"), pf = el.querySelector("#pf");
      if (pa) pa.onclick = () => pf.click();
      pf.onchange = async () => {
        err = "";
        for (const f of [...pf.files].slice(0, MAXPH - ph.length)) { try { ph.push(await shrink(f)); } catch { err = T("Не удалось открыть это фото"); } }
        redraw();
      };
      el.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { ph.splice(+b.dataset.rm, 1); redraw(); }));
      el.querySelectorAll("[data-big]").forEach((i) => (i.onclick = () => { big = +i.dataset.big; redraw(); }));
      const pb = el.querySelector("#pb"); if (pb) pb.onclick = () => { big = -1; redraw(); };
      const del = el.querySelector("#del");
      if (del) del.onclick = async () => {
        if (!sure) { sure = true; redraw(); return; }
        busy = true; err = ""; redraw();
        try {
          if (item.kind === "class") await rpc("delete_hw", { p_token: cls.token, p_id: item.id });
          else hwl.mine = hwl.mine.filter((x) => x.id !== item.id);
          delete hwl.done[item.id]; delete hph[item.id]; saveHw(); savePh(); close(); render(); if (cls) sync();
        } catch (e) { busy = false; sure = false; err = msgOf(e); redraw(); }
      };
      el.querySelector("#go").onclick = async () => {
        if (!ro && !body.trim()) { err = T("Напишите, что задали"); redraw(); return; }
        busy = true; err = ""; redraw();
        let id = edit ? item.id : null;
        try {
          if (scope === "me" && !ro) {
            const rec = { subj: subj || "", body: body.trim(), due: due || "" };
            if (edit) Object.assign(hwl.mine.find((x) => x.id === id) || {}, rec);
            else { id = crypto.randomUUID(); hwl.mine.push({ id, ...rec, at: new Date().toISOString() }); }
          } else if (!ro && edit) await rpc("update_hw", { p_token: cls.token, p_id: id, p_subj: subj, p_body: body.trim(), p_due: due || null });
          else if (!ro) { const r = await rpc("add_hw", { p_token: cls.token, p_subj: subj, p_body: body.trim(), p_due: due || null }); id = r && r.id; }
          const before = hph[id]; if (ph.length) hph[id] = ph; else delete hph[id];
          if (id && !savePh()) { if (before) hph[id] = before; else delete hph[id]; busy = false; err = T("На устройстве не хватило места для фото"); redraw(); return; }
          saveHw(); close(); render(); if (cls) sync();
        } catch (e) { busy = false; err = msgOf(e); redraw(); }
      };
    },
  }));
}

/* ---------- клавиатура: стрелки листают дни, G — настройки ---------- */
document.addEventListener("keydown", (e) => {
  if (!$("#sheet").hidden || e.metaKey || e.ctrlKey) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    const k = new Date(sel + "T12:00:00"); let d = addDays(k, e.key === "ArrowRight" ? 1 : -1);
    while ((d.getDay() + 6) % 7 >= days()) d = addDays(d, e.key === "ArrowRight" ? 1 : -1);
    Motion.nav = { t: view === "week" ? "blk" : "day", d: e.key === "ArrowRight" ? 1 : -1 };
    sel = iso(d); weekShift = Math.round((mondayOf(d) - mondayOf(new Date())) / 6048e5); render();
  }
});

render();
const urlCode = new URLSearchParams(location.search).get("class");
if (urlCode && !cls) { st.setup = true; save(); history.replaceState(null, "", location.pathname); openJoin(urlCode); }
else if (!st.setup) { st.setup = true; save(); openSettings(); }
if (sessionStorage.getItem("ss_reopen_settings")) { try { sessionStorage.removeItem("ss_reopen_settings"); } catch {} setTimeout(openSettings, 50); }   // первый запуск: выбрать класс
if (cls) sync();
setInterval(render, 15000);
setInterval(() => { if (cls && !document.hidden) sync(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { render(); if (cls) sync(); } });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
