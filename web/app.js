"use strict";
/* Расписание (веб). Данные пока только в браузере (localStorage). */

/* ---------- каталог (как в приложении Android) ---------- */
const S = (id, ru, e, c, r) => ({ id, ru, e, c, r });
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
const BY = Object.fromEntries(SUBJ.map((s) => [s.id, s]));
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
  return { grade, program, shift, six, week: genWeek(program, grade, six), overrides: [], setup: false };
}
let st = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { return fresh(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} };

/* ---------- даты ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = (d) => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7));
const DOW = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const DOWL = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"];
const MON = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const holidayOn = (d) => { const k = iso(d); const h = (HOL[st.program] || HOL.kz).find((x) => k >= x[1] && k <= x[2]); return h ? h[0] : null; };
const days = () => (st.six ? 6 : 5);

/** Уроки даты: постоянное расписание + замены недели. */
function lessonsOf(d) {
  const dow = (d.getDay() + 6) % 7;
  if (dow >= days()) return [];
  const base = st.week[dow] || [];
  const wk = iso(mondayOf(d));
  const ov = st.overrides.filter((o) => o.week === wk && o.day === dow);
  const n = Math.max(base.length, ...ov.map((o) => o.idx + 1), 0);
  const bells = bellsOf(st.shift);
  const out = [];
  for (let i = 0; i < n; i++) {
    const o = ov.find((x) => x.idx === i);
    const l = o ? o.lesson : base[i];
    const b = bells[i];
    if (l && b) out.push({ idx: i, subj: l.subj, room: l.room, start: b.start, end: b.end, replaced: !!o });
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

function hero(n) {
  const L = n.list;
  const row = (l) => (l ? BY[l.subj] : null);
  let lbl = "", emo = "🙂", name = "", big = "", unit = "", meta = "", bar = "", idle = false;
  const chip = (t) => `<span class="chip">${esc(t)}</span>`;
  switch (n.phase) {
    case "LESSON": { const l = L[n.cur], s = row(l); lbl = `Урок ${l.idx + 1} · сейчас`; emo = s.e; name = s.ru; big = n.left; unit = "мин до звонка";
      meta = chip(`${fmt(l.start)}–${fmt(l.end)}`) + (l.room ? chip("каб. " + l.room) : "");
      bar = `<div class="bar"><i style="width:${Math.round((n.done / n.total) * 100)}%"></i></div>`; break; }
    case "BREAK": { const l = L[n.next], s = row(l); lbl = "Перемена"; emo = "☕"; name = `Дальше: ${s.ru}`; big = n.left; unit = "мин до урока";
      meta = chip(`${fmt(l.start)}–${fmt(l.end)}`) + (l.room ? chip("каб. " + l.room) : ""); break; }
    case "BEFORE": { const l = L[0], s = row(l); lbl = "Скоро школа"; emo = s.e; name = `Первый урок: ${s.ru}`; big = n.left > 119 ? `${Math.floor(n.left / 60)}:${String(n.left % 60).padStart(2, "0")}` : n.left; unit = n.left > 119 ? "ч до начала" : "мин до начала";
      meta = chip(fmt(l.start)) + (l.room ? chip("каб. " + l.room) : ""); break; }
    case "AFTER": lbl = "Готово"; emo = "✅"; name = "Уроки на сегодня закончились"; idle = true; break;
    case "DAYOFF": lbl = "Выходной"; emo = "🛋️"; name = "Сегодня уроков нет"; idle = true; break;
    case "EMPTY": lbl = "Сегодня"; emo = "🙂"; name = "Уроков нет"; idle = true; break;
    case "HOLIDAY": lbl = "Каникулы"; emo = "🏖️"; name = `${n.hol} каникулы`; idle = true; break;
  }
  return `<section class="hero ${idle ? "idle" : ""}"><div class="lbl">${esc(lbl)}</div><div class="emo" aria-hidden="true">${emo}</div>
    <div class="name">${esc(name)}</div>${big !== "" ? `<div class="big"><b>${big}</b><span>${unit}</span></div>` : ""}
    ${meta ? `<div class="meta">${meta}</div>` : ""}${bar}</section>`;
}

function strip() {
  const mon = addDays(mondayOf(new Date()), weekShift * 7);
  const today = iso(new Date());
  let h = '<div class="days" role="tablist" aria-label="Дни недели">';
  for (let i = 0; i < days(); i++) {
    const d = addDays(mon, i), k = iso(d), has = lessonsOf(d).length > 0 && !holidayOn(d);
    h += `<button class="day ${k === sel ? "on" : ""} ${k === today ? "today" : ""} ${has ? "has" : ""}" role="tab" aria-selected="${k === sel}" data-d="${k}">
      <small>${DOW[i]}</small><b>${d.getDate()}</b><span class="dot"></span></button>`;
  }
  return h + "</div>";
}

function list(n) {
  const d = new Date(sel + "T12:00:00");
  const isToday = sel === iso(new Date());
  const hol = holidayOn(d);
  const ls = hol ? [] : lessonsOf(d);
  const m = new Date().getHours() * 60 + new Date().getMinutes();
  const title = `${DOWL[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MON[d.getMonth()]}`;
  let h = `<div class="cap">${title[0].toUpperCase() + title.slice(1)}${ls.length ? ` · ${ls.length} ${ls.length === 1 ? "урок" : ls.length < 5 ? "урока" : "уроков"}` : ""}</div><div class="group">`;
  if (!ls.length) h += `<div class="empty">${hol ? hol + " каникулы 🏖️" : "В этот день уроков нет"}</div>`;
  ls.forEach((l, i) => {
    const s = BY[l.subj] || { ru: l.subj, e: "📘", c: "#8E8E93" };
    const cur = isToday && m >= l.start && m < l.end, past = isToday && m >= l.end;
    h += `<div class="row ${cur ? "cur" : ""} ${past ? "past" : ""}"><div class="tm"><b>${fmt(l.start)}</b>${fmt(l.end)}</div>
      <div class="tile" style="background:${s.c}33">${s.e}</div>
      <div class="rn"><b>${esc(s.ru)}</b><span>${l.room ? "каб. " + esc(l.room) : "&nbsp;"}${l.replaced ? " · замена" : ""}</span></div>
      <div class="num">${l.idx + 1}</div></div>`;
  });
  return h + "</div>";
}

function render() {
  const n = nowInfo();
  const t = new Date();
  $("#app").innerHTML = `<header class="top"><div><h1>Главная</h1><div class="sub">${DOWL[(t.getDay() + 6) % 7][0].toUpperCase() + DOWL[(t.getDay() + 6) % 7].slice(1)}, ${t.getDate()} ${MON[t.getMonth()]} · ${st.grade} кл · ${st.shift} смена</div></div>
    <button class="round" id="gear" aria-label="Настройки">${GEAR}</button></header>
    <div class="cols"><div class="l">${hero(n)}${strip()}</div><div class="r">${list(n)}
    <p class="note">Данные хранятся только в этом браузере. Общий код класса и домашку добавим следующим этапом.</p></div></div>`;
  $("#gear").onclick = openSettings;
  document.querySelectorAll(".day").forEach((b) => (b.onclick = () => { sel = b.dataset.d; render(); }));
}

/* ---------- настройки ---------- */
function openSettings() {
  const d = { grade: st.grade, program: st.program, shift: st.shift, six: st.six };
  const el = $("#sheet");
  const draw = () => {
    el.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="Настройки"><h2>Настройки</h2>
      <p class="hint">Расписание создаётся по классу и программе. Потом его можно поправить.</p>
      <div class="fld"><span class="l">Класс</span><div class="grades">${[5,6,7,8,9,10,11].map((g) => `<button data-g="${g}" class="${d.grade === g ? "on" : ""}">${g}</button>`).join("")}</div></div>
      <div class="fld"><span class="l">Программа</span><div class="seg"><button data-p="kz" class="${d.program === "kz" ? "on" : ""}">Казахстан</button><button data-p="ru" class="${d.program === "ru" ? "on" : ""}">Россия</button></div></div>
      <div class="fld"><span class="l">Смена</span><div class="seg"><button data-s="1" class="${d.shift === 1 ? "on" : ""}">1 смена</button><button data-s="2" class="${d.shift === 2 ? "on" : ""}">2 смена</button></div></div>
      <div class="sw"><span>Учёба по субботам</span><button class="tg ${d.six ? "on" : ""}" id="six" role="switch" aria-checked="${d.six}" aria-label="Учёба по субботам"></button></div>
      <button class="btn" id="ok">Применить и создать расписание</button><button class="btn ghost" id="no">Отмена</button></div>`;
    el.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { d.grade = +b.dataset.g; draw(); }));
    el.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { d.program = b.dataset.p; draw(); }));
    el.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { d.shift = +b.dataset.s; draw(); }));
    $("#six").onclick = () => { d.six = !d.six; draw(); };
    $("#no").onclick = close;
    $("#ok").onclick = () => { st = { ...fresh(d.grade, d.program, d.shift, d.six), setup: true }; save(); close(); render(); };
  };
  const close = () => { el.hidden = true; el.innerHTML = ""; document.removeEventListener("keydown", esc2); };
  const esc2 = (e) => { if (e.key === "Escape") close(); };
  el.onclick = (e) => { if (e.target === el) close(); };
  document.addEventListener("keydown", esc2);
  draw(); el.hidden = false;
  const pn = el.querySelector(".panel"); pn.tabIndex = -1; pn.style.outline = "none"; pn.focus({ preventScroll: true });
}

/* ---------- клавиатура: стрелки листают дни, G — настройки ---------- */
document.addEventListener("keydown", (e) => {
  if (!$("#sheet").hidden || e.metaKey || e.ctrlKey) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    const k = new Date(sel + "T12:00:00"); let d = addDays(k, e.key === "ArrowRight" ? 1 : -1);
    while ((d.getDay() + 6) % 7 >= days()) d = addDays(d, e.key === "ArrowRight" ? 1 : -1);
    sel = iso(d); weekShift = Math.round((mondayOf(d) - mondayOf(new Date())) / 6048e5); render();
  }
});

render();
if (!st.setup) { st.setup = true; save(); openSettings(); }   // первый запуск: выбрать класс
setInterval(render, 15000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
