/* Движок анимаций сайта. Режимы: pro (фирменные), basic (базовые), none (без анимаций).
   Подвижные плашки у переключателей, защита от тормозов, общие кривые. */
(function () {
  var KEY = "ss_motion_v1", doc = document.documentElement;
  var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);
  var M = (window.Motion = { reduce: reduce, lite: false });
  M.mode = (function () { try { var v = localStorage.getItem(KEY); if (v === "pro" || v === "basic" || v === "none") return v; } catch (e) {} return reduce ? "none" : "pro"; })();
  doc.setAttribute("data-mode", M.mode);
  M.ease = { out: "cubic-bezier(.2,.9,.25,1)", pop: "cubic-bezier(.22,1.2,.4,1)", spring: "cubic-bezier(.34,1.56,.64,1)" };
  M.set = function (m) {
    M.mode = m; M.lite = false; doc.removeAttribute("data-perf"); doc.setAttribute("data-mode", m);
    try { localStorage.setItem(KEY, m); } catch (e) {}
  };
  var busyUntil = 0;
  M.busy = function (ms) { busyUntil = performance.now() + (ms || 1800); };
  M.vib = function (n) { if (M.mode === "pro" && navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
  /** pro — сложная анимация, basic — простая, none — лёгкое появление */
  M.play = function (el, pro, basic, optPro, optBasic) {
    if (!el.animate) return null;
    if (M.mode === "pro") return el.animate(pro, optPro);
    if (M.mode === "basic") return el.animate(basic || [{ opacity: 0 }, { opacity: 1 }], optBasic || { duration: 200, easing: "ease" });
    return el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, easing: "linear" });
  };

  /* цвета текста у выбранного и прежнего пункта меняются вместе с плашкой, а не раньше неё */
  function swapColors(on, off) {
    var A = [on].concat([].slice.call(on.querySelectorAll("*"))), B = [off].concat([].slice.call(off.querySelectorAll("*"))), ca = [], cb = [];
    A.forEach(function (a, i) { var b = B[i]; if (!b) return; ca[i] = getComputedStyle(a).color; cb[i] = getComputedStyle(b).color; a.style.transition = b.style.transition = "none"; a.style.color = cb[i]; b.style.color = ca[i]; });
    void on.offsetWidth;
    var t = "color " + (M.mode === "pro" ? ".34s" : ".22s") + " ease " + (M.mode === "pro" ? ".1s" : "0s");
    A.forEach(function (a, i) { var b = B[i]; if (!b) return; a.style.transition = b.style.transition = t; a.style.color = ca[i]; b.style.color = cb[i]; });
    setTimeout(function () { A.concat(B).forEach(function (x) { x.style.color = ""; x.style.transition = ""; }); }, 700);
  }

  /* ---------- подвижная плашка у переключателей ---------- */
  var prev = {};
  M.plates = function (root) {
    (root || document).querySelectorAll("[data-k]").forEach(function (seg) {
      if (!seg.classList.contains("seg") && !seg.classList.contains("days")) return;
      var btns = [].slice.call(seg.children).filter(function (b) { return b.tagName === "BUTTON"; });
      var on = -1; btns.forEach(function (b, i) { if (b.classList.contains("on")) on = i; });
      var k = seg.getAttribute("data-k"), plate = null;
      [].slice.call(seg.children).forEach(function (c) { if (c.classList.contains("plate")) plate = c; });
      if (on < 0 || !seg.offsetWidth) { if (plate) plate.remove(); seg.classList.remove("pl"); delete prev[k]; return; }
      if (!plate) { plate = document.createElement("i"); plate.className = "plate"; seg.insertBefore(plate, seg.firstChild); }
      seg.classList.add("pl");
      var put = function (i) { var b = btns[i]; plate.style.left = b.offsetLeft + "px"; plate.style.right = seg.clientWidth - b.offsetLeft - b.offsetWidth + "px"; };
      var from = prev[k]; prev[k] = on;
      if (from === undefined || from === on || from >= btns.length || M.mode === "none") { plate.style.transition = "none"; put(on); return; }
      var dir = on > from ? 1 : -1;
      swapColors(btns[on], btns[from]);
      plate.style.transition = "none"; put(from); void plate.offsetWidth;
      if (M.mode === "basic") plate.style.transition = "left .28s ease,right .28s ease";
      else { var fast = ".24s " + M.ease.out, slow = ".52s cubic-bezier(.3,1.3,.45,1)"; plate.style.transition = dir > 0 ? "right " + fast + ",left " + slow : "left " + fast + ",right " + slow; }
      put(on);
      if (M.mode === "pro" && plate.animate) plate.animate([{ transform: "scale(1,1)" }, { transform: "scale(1.03,.8)", offset: 0.35 }, { transform: "scale(1,1)" }], { duration: 560, easing: "ease-out" });
      M.vib(8);
    });
  };
  /* ---------- появление содержимого при переключении ---------- */
  M.nav = null;
  M.enterRows = function (g, dir) {
    if (!g) return; M.busy(1200);
    var rows = [].slice.call(g.querySelectorAll(".row,.cell")), cap = g.previousElementSibling;
    if (M.mode === "pro") {
      if (!rows.length) rows = [g];
      rows.forEach(function (r, i) { r.animate([{ transform: "translateX(" + dir * 34 + "px) scale(.97)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560, delay: Math.min(i, 8) * 45, easing: M.ease.out, fill: "backwards" }); });
      if (cap && cap.classList.contains("cap")) cap.animate([{ transform: "translateX(" + dir * 20 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: M.ease.out });
    } else M.play(g, null, null, null, { duration: 180 });
  };
  M.enterBlock = function (el, dir) {
    if (!el) return; M.busy(1200);
    M.play(el, [{ transform: "translateX(" + dir * 40 + "px) scale(.98)", opacity: 0 }, { transform: "none", opacity: 1 }], null, { duration: 540, easing: M.ease.out });
  };

  /* ---------- окна: вырастают из нажатой кнопки ---------- */
  M.lastTap = null;
  addEventListener("pointerdown", function (e) { var t = e.target.closest && e.target.closest("button,.row,.cell,[role=button]"); M.lastTap = t ? { el: t, t: performance.now() } : null; }, true);
  M.tapEl = function () { var l = M.lastTap; return l && performance.now() - l.t < 1500 && l.el.isConnected ? l.el : null; };
  function center(r) { return [r.left + r.width / 2, r.top + r.height / 2]; }
  function morph(panel, from, to, radFrom, radTo) {
    var a = center(from), b = center(to);
    return [{ transform: "translate(" + (a[0] - b[0]) + "px," + (a[1] - b[1]) + "px) scale(" + from.width / to.width + "," + from.height / to.height + ")", borderRadius: radFrom, opacity: 0.9 }, { transform: "none", borderRadius: radTo, opacity: 1 }];
  }
  M.sheetIn = function (sheet, origin) {
    var panel = sheet.querySelector(".panel"); if (!panel || !panel.animate) return; M.busy(1400);
    sheet.style.pointerEvents = "";
    if (M.mode !== "pro") return;                                   // базовый и «без» — обычная анимация из CSS
    var cs = getComputedStyle(sheet).backgroundColor;
    sheet.animate([{ backgroundColor: "rgba(0,0,0,0)" }, { backgroundColor: cs }], { duration: 420, easing: "ease-out" });
    var pr = panel.getBoundingClientRect(), vis = origin && origin.getBoundingClientRect();
    if (vis && vis.width > 0 && vis.bottom > 0 && vis.top < innerHeight) {
      panel.animate(morph(panel, vis, pr, "99px", getComputedStyle(panel).borderRadius), { duration: 680, easing: "cubic-bezier(.2,.95,.25,1.02)" });
      [].slice.call(panel.children).forEach(function (c, i) { c.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 0, transform: "translateY(14px)", offset: 0.42 }, { opacity: 1, transform: "none" }], { duration: 680 + i * 18, easing: M.ease.out }); });
    } else panel.animate([{ transform: "translateY(70px)", opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 520, easing: M.ease.spring });
  };
  M.sheetOut = function (sheet, origin, done) {
    var panel = sheet.querySelector(".panel"); sheet.style.pointerEvents = "none";
    if (!panel || !panel.animate) { done(); return; }
    var a, pr = panel.getBoundingClientRect(), vis = origin && origin.isConnected && origin.getBoundingClientRect(), cs = getComputedStyle(sheet).backgroundColor;
    if (M.mode === "pro") {
      sheet.animate([{ backgroundColor: cs }, { backgroundColor: "rgba(0,0,0,0)" }], { duration: 380, fill: "forwards" });
      if (vis && vis.width > 0 && vis.bottom > 0 && vis.top < innerHeight) {
        var f = morph(panel, vis, pr, "99px", getComputedStyle(panel).borderRadius); f.reverse();
        a = panel.animate(f.map(function (k, i) { k.opacity = i ? 0 : 1; return k; }), { duration: 460, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
      } else a = panel.animate([{ transform: "none" }, { transform: "translateY(" + Math.max(120, innerHeight - pr.top) + "px)" }], { duration: 340, easing: "cubic-bezier(.4,0,.8,.4)", fill: "forwards" });
    } else if (M.mode === "basic") a = panel.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(50px)", opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" });
    else a = sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" });
    var fin = false, go = function () { if (!fin) { fin = true; done(); } }; a.onfinish = go; setTimeout(go, 700);
  };

  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { M.plates(); }, 80); });

  /* ---------- защита от тормозов ---------- */
  (function () {
    var last = performance.now(), acc = [], slow = 0;
    function frame(t) {
      var d = t - last; last = t;
      if (d < 500 && t < busyUntil) acc.push(d);
      if (acc.length >= 40) {
        var avg = acc.reduce(function (a, b) { return a + b; }, 0) / acc.length; acc = []; slow = avg > 26 ? slow + 1 : 0;
        if (slow >= 2 && M.mode === "pro" && !M.lite) { M.lite = true; doc.setAttribute("data-perf", "lite"); if (M.onLite) M.onLite(); }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();
})();
