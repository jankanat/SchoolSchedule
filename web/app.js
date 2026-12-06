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
    <div class="cols"><div class="l">${hero(n)}${strip()}</div><div class="r">${list(n)}${hwHtml()}
    <p class="note">${cls ? "Класс виден всем, у кого есть код." : "Без класса данные хранятся только в этом браузере."}</p></div></div>`;
  $("#gear").onclick = openSettings;
  const add = $("#hwadd"); if (add) add.onclick = openHw;
  const cfg = $("#hwcfg"); if (cfg) cfg.onclick = openSettings;
  document.querySelectorAll(".hwdel").forEach((b) => (b.onclick = async () => { b.disabled = true; try { await rpc("delete_hw", { p_token: cls.token, p_id: b.dataset.id }); } catch {} sync(); }));
  document.querySelectorAll(".day").forEach((b) => (b.onclick = () => { sel = b.dataset.d; render(); }));
}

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
  bad_code: "Неверный код класса", banned: "Создатель класса закрыл вам вход", rate: "Слишком много попыток, подождите минуту",
  full: "Достигнут лимит класса", bad_initials: "Нужны ровно две буквы: первая буква имени и первая буква фамилии",
  not_member: "Вас нет в этом классе", not_owner: "Это может сделать только создатель", bad_data: "Неверные данные",
  try_again: "Не получилось, попробуйте ещё раз", owner_cannot_leave: "Создатель не может выйти из класса",
};
const msgOf = (e) => (e.message === "offline" ? "Нет интернета" : MSG[e.code] || "Не получилось, попробуйте ещё раз");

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
  cls = { ...cls, code: c.code, owner: c.owner, initials: c.initials, homework: d.homework || [], at: Date.now() };
  const week = Array.isArray(c.week) ? c.week.slice(0, 6) : [];
  while (week.length < 6) week.push([]);
  st = { ...st, grade: c.grade, program: c.program, shift: c.shift, six: c.six, week, overrides: [], setup: true };
  save(); saveCls();
}
let syncing = false;
async function sync() {
  if (!cls || syncing) return;
  syncing = true;
  try { applyData(await rpc("get_class", { p_token: cls.token })); }
  catch (e) { if (e.code === "not_member") { cls = null; saveCls(); } }   // нет сети — остаются сохранённые данные
  syncing = false; render();
}
const initialsOf = (v) => { const x = String(v || "").replace(/[^\p{L}]/gu, ""); return [...x].length === 2 ? x : ""; };
const shortDate = (iso_) => { if (!iso_) return ""; const d = new Date(iso_ + "T12:00:00"); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const ago = (t) => {
  const d = new Date(t), now = new Date(), mins = Math.round((now - d) / 6e4);
  if (mins < 2) return "только что"; if (mins < 60) return mins + " мин назад";
  const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (iso(d) === iso(now)) return "сегодня " + hhmm; return `${d.getDate()} ${MON[d.getMonth()]}`;
};
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
const linkOf = () => `${location.origin}${location.pathname}?class=${cls.code}`;

/* ---------- окна ---------- */
function openSheet(build) {
  const el = $("#sheet");
  const close = () => { el.hidden = true; el.innerHTML = ""; document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  el.onclick = (e) => { if (e.target === el) close(); };
  document.addEventListener("keydown", onKey);
  const redraw = () => {
    const v = build(redraw, close);
    el.innerHTML = `<div class="panel" role="dialog" aria-modal="true" tabindex="-1" style="outline:none">${v.html}</div>`;
    v.bind(el);
  };
  redraw(); el.hidden = false;
  el.querySelector(".panel").focus({ preventScroll: true });
}

function openSettings() {
  const d = { grade: st.grade, program: st.program, shift: st.shift, six: st.six };
  openSheet((redraw, close) => ({
    html: `<h2>Настройки</h2>` + (cls ? classBlock() : `<p class="hint">Расписание создаётся по классу и программе. Потом его можно поправить.</p>
      <div class="fld"><span class="l">Класс</span><div class="grades">${[5,6,7,8,9,10,11].map((g) => `<button data-g="${g}" class="${d.grade === g ? "on" : ""}">${g}</button>`).join("")}</div></div>
      <div class="fld"><span class="l">Программа</span><div class="seg"><button data-p="kz" class="${d.program === "kz" ? "on" : ""}">Казахстан</button><button data-p="ru" class="${d.program === "ru" ? "on" : ""}">Россия</button></div></div>
      <div class="fld"><span class="l">Смена</span><div class="seg"><button data-s="1" class="${d.shift === 1 ? "on" : ""}">1 смена</button><button data-s="2" class="${d.shift === 2 ? "on" : ""}">2 смена</button></div></div>
      <div class="sw"><span>Учёба по субботам</span><button class="tg ${d.six ? "on" : ""}" id="six" role="switch" aria-checked="${d.six}" aria-label="Учёба по субботам"></button></div>
      <button class="btn" id="ok">Применить и создать расписание</button>
      <div class="cap sheetcap">Общий класс</div>
      <p class="hint">Создайте класс, чтобы друзья видели то же расписание и общую домашку, или войдите по коду.</p>
      <button class="btn" id="mk">Создать класс</button><button class="btn ghost" id="jn">Войти по коду</button>`)
      + `<button class="btn ghost" id="no">Закрыть</button>`,
    bind(el) {
      el.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { d.grade = +b.dataset.g; redraw(); }));
      el.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => { d.program = b.dataset.p; redraw(); }));
      el.querySelectorAll("[data-s]").forEach((b) => (b.onclick = () => { d.shift = +b.dataset.s; redraw(); }));
      const six = el.querySelector("#six"); if (six) six.onclick = () => { d.six = !d.six; redraw(); };
      const ok = el.querySelector("#ok"); if (ok) ok.onclick = () => { st = { ...fresh(d.grade, d.program, d.shift, d.six), setup: true }; save(); close(); render(); };
      el.querySelector("#no").onclick = close;
      const mk = el.querySelector("#mk"); if (mk) mk.onclick = () => { close(); openCreate(d); };
      const jn = el.querySelector("#jn"); if (jn) jn.onclick = () => { close(); openJoin(""); };
      bindClass(el, redraw, close);
    },
  }));
}

function classBlock() {
  return `<div class="cap sheetcap" style="padding-top:14px">Ваш класс</div>
    <div class="codebox"><div class="code">${esc(cls.code || "…")}</div><div class="who">Вы: ${esc(cls.initials || "")}${cls.owner ? " · создатель" : ""}</div></div>
    <div class="two"><button class="btn ghost" id="cpc">Скопировать код</button><button class="btn ghost" id="cpl">Скопировать ссылку</button></div>
    <p class="hint">Класс виден всем, у кого есть код. Не отправляйте его посторонним.</p>
    ${cls.owner ? `<button class="btn ghost" id="mem">Участники и доступ</button>` : `<button class="btn ghost danger" id="lv">Выйти из класса</button>`}`;
}
function bindClass(el, redraw, close) {
  if (!cls) return;
  const flash = async (btn, text) => { const o = btn.textContent; btn.textContent = text; setTimeout(() => (btn.textContent = o), 1400); };
  const c1 = el.querySelector("#cpc"); if (c1) c1.onclick = async () => flash(c1, (await copyText(cls.code)) ? "Скопировано" : "Выделите и скопируйте");
  const c2 = el.querySelector("#cpl"); if (c2) c2.onclick = async () => flash(c2, (await copyText(linkOf())) ? "Скопировано" : "Не получилось");
  const mem = el.querySelector("#mem"); if (mem) mem.onclick = () => { close(); openMembers(); };
  const lv = el.querySelector("#lv");
  if (lv) lv.onclick = () => {
    if (lv.dataset.sure !== "1") { lv.dataset.sure = "1"; lv.textContent = "Точно выйти?"; return; }
    rpc("leave_class", { p_token: cls.token }).catch(() => {}); cls = null; saveCls(); close(); render();
  };
}

function openCreate(d) {
  let err = "", busy = false, val = "";
  openSheet((redraw, close) => ({
    html: `<h2>Создать класс</h2><p class="hint">Расписание берётся из ваших настроек: ${d.grade} класс, ${d.program === "kz" ? "Казахстан" : "Россия"}, ${d.shift} смена${d.six ? ", с субботой" : ""}.
      Друзья смогут его читать и записывать домашку.</p>
      <div class="fld"><label for="ini">Ваши инициалы: первая буква имени и первая буква фамилии</label>
      <input id="ini" class="inp" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Например, АК" value="${esc(val)}"></div>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="go" ${busy ? "disabled" : ""}>${busy ? "Создаю…" : "Создать класс"}</button><button class="btn ghost" id="no">Отмена</button>`,
    bind(el) {
      const inp = el.querySelector("#ini"); inp.oninput = () => (val = inp.value);
      el.querySelector("#no").onclick = close;
      el.querySelector("#go").onclick = async () => {
        const ini = initialsOf(val); if (!ini) { err = MSG.bad_initials; redraw(); return; }
        busy = true; err = ""; redraw();
        try {
          const r = await rpc("create_class", { p_initials: ini, p_device: device(), p_grade: st.grade, p_program: st.program, p_shift: st.shift, p_six: st.six, p_week: st.week });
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
    html: `<h2>Войти в класс</h2><p class="hint">Код вам даёт тот, кто создал класс.</p>
      <div class="fld"><label for="cd">Код класса</label><input id="cd" class="inp mono" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="K7M2-9QXA" value="${esc(code)}"></div>
      <div class="fld"><label for="ini">Ваши инициалы: первая буква имени и первая буква фамилии</label><input id="ini" class="inp" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Например, БС" value="${esc(val)}"></div>
      <p class="hint">Создатель класса видит инициалы и время входа участников.</p>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="go" ${busy ? "disabled" : ""}>${busy ? "Вхожу…" : "Войти"}</button><button class="btn ghost" id="no">Отмена</button>`,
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
      html: `<h2>Участники</h2><p class="hint">Код: <b class="mono">${esc(cls.code)}</b>. Удалённый человек не сможет войти снова с этого устройства. Чтобы закрыть вход полностью, смените код.</p>
        ${err ? `<p class="err">${esc(err)}</p>` : ""}
        <div class="group mem">${list === null ? `<div class="empty">Загружаю…</div>` : list.map((m) => `<div class="row"><div class="rn"><b>${esc(m.initials)}${m.owner ? " · создатель" : ""}</b><span>вошёл ${ago(m.joined)} · был ${ago(m.seen)}</span></div>${m.owner ? "" : `<button class="small danger" data-k="${m.id}">Удалить</button>`}</div>`).join("")}</div>
        ${newCode ? `<p class="hint">Новый код: <b class="mono">${esc(newCode)}</b></p>` : ""}
        <button class="btn ghost" id="cc">Сменить код</button><button class="btn ghost" id="no">Закрыть</button>`,
      bind(el) {
        el.querySelector("#no").onclick = close;
        el.querySelectorAll("[data-k]").forEach((b) => (b.onclick = async () => {
          if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Точно?"; return; }
          try { await rpc("kick_member", { p_token: cls.token, p_member: b.dataset.k }); } catch (e) { err = msgOf(e); }
          list = null; load(redraw);
        }));
        const cc = el.querySelector("#cc");
        cc.onclick = async () => {
          if (cc.dataset.sure !== "1") { cc.dataset.sure = "1"; cc.textContent = "Старый код перестанет работать. Сменить?"; return; }
          try { newCode = await rpc("change_code", { p_token: cls.token }); cls.code = newCode; saveCls(); err = ""; } catch (e) { err = msgOf(e); }
          redraw();
        };
      },
    };
  });
}

/* ---------- домашка ---------- */
function nextLessonDate(subj) {
  for (let i = 1; i <= 14; i++) { const d = addDays(new Date(), i); if (lessonsOf(d).some((l) => l.subj === subj)) return iso(d); }
  return iso(addDays(new Date(), 1));
}
function hwHtml() {
  if (!cls) return `<div class="cap">Домашка</div><div class="group"><div class="empty">Общая домашка появится, когда вы создадите класс или войдёте по коду.<br><button class="link" id="hwcfg">Открыть настройки</button></div></div>`;
  const today = iso(new Date());
  const items = (cls.homework || []).filter((h) => !h.due || h.due >= today)
    .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || b.at.localeCompare(a.at));
  let h = `<div class="cap capbtn"><span>Домашка · общая</span><button class="small" id="hwadd">+ Добавить</button></div><div class="group">`;
  if (!items.length) h += `<div class="empty">Пока ничего не задано</div>`;
  items.forEach((x) => {
    const s = BY[x.subj] || { ru: x.subj, e: "📘", c: "#8E8E93" };
    h += `<div class="row"><div class="tile" style="background:${s.c}33">${s.e}</div><div class="rn wrap"><b>${esc(s.ru)}${x.due ? `<em> · на ${shortDate(x.due)}</em>` : ""}</b><span>${esc(x.body)}</span><small>${esc(x.author)}</small></div>
      ${x.mine || cls.owner ? `<button class="x hwdel" data-id="${x.id}" aria-label="Удалить">✕</button>` : ""}</div>`;
  });
  return h + "</div>";
}
function openHw() {
  const subjs = [...new Set(st.week.flat().map((l) => l.subj))].filter((id) => BY[id]);
  let subj = subjs[0], body = "", due = subj ? nextLessonDate(subj) : iso(addDays(new Date(), 1)), err = "", busy = false;
  openSheet((redraw, close) => ({
    html: `<h2>Новая домашка</h2>
      <div class="fld"><label for="sj">Предмет</label><select id="sj" class="inp">${subjs.map((id) => `<option value="${id}" ${id === subj ? "selected" : ""}>${BY[id].e} ${esc(BY[id].ru)}</option>`).join("")}</select></div>
      <div class="fld"><label for="bd">Что задали</label><textarea id="bd" class="inp" rows="3" maxlength="500" placeholder="Например, № 123, 124, стр. 45">${esc(body)}</textarea></div>
      <div class="fld"><label for="du">На какую дату</label><input id="du" class="inp" type="date" value="${due}"></div>
      <p class="hint">Запись увидят все в классе. Подпись: ${esc(cls.initials || "")}.</p>
      ${err ? `<p class="err">${esc(err)}</p>` : ""}<button class="btn" id="go" ${busy ? "disabled" : ""}>${busy ? "Сохраняю…" : "Записать"}</button><button class="btn ghost" id="no">Отмена</button>`,
    bind(el) {
      const sj = el.querySelector("#sj"), bd = el.querySelector("#bd"), du = el.querySelector("#du");
      sj.onchange = () => { subj = sj.value; due = nextLessonDate(subj); du.value = due; };
      bd.oninput = () => (body = bd.value); du.onchange = () => (due = du.value);
      el.querySelector("#no").onclick = close;
      el.querySelector("#go").onclick = async () => {
        if (!body.trim()) { err = "Напишите, что задали"; redraw(); return; }
        busy = true; err = ""; redraw();
        try { await rpc("add_hw", { p_token: cls.token, p_subj: subj, p_body: body, p_due: due || null }); close(); sync(); }
        catch (e) { busy = false; err = msgOf(e); redraw(); }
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
    sel = iso(d); weekShift = Math.round((mondayOf(d) - mondayOf(new Date())) / 6048e5); render();
  }
});

render();
const urlCode = new URLSearchParams(location.search).get("class");
if (urlCode && !cls) { st.setup = true; save(); history.replaceState(null, "", location.pathname); openJoin(urlCode); }
else if (!st.setup) { st.setup = true; save(); openSettings(); }   // первый запуск: выбрать класс
if (cls) sync();
setInterval(render, 15000);
setInterval(() => { if (cls && !document.hidden) sync(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { render(); if (cls) sync(); } });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
