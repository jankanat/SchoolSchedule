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
      plate.style.transition = "none"; put(from); void plate.offsetWidth;
      if (M.mode === "basic") plate.style.transition = "left .28s ease,right .28s ease";
      else { var fast = ".24s " + M.ease.out, slow = ".52s cubic-bezier(.3,1.3,.45,1)"; plate.style.transition = dir > 0 ? "right " + fast + ",left " + slow : "left " + fast + ",right " + slow; }
      put(on);
      if (M.mode === "pro" && plate.animate) plate.animate([{ transform: "scale(1,1)" }, { transform: "scale(1.03,.8)", offset: 0.35 }, { transform: "scale(1,1)" }], { duration: 560, easing: "ease-out" });
      M.vib(8);
    });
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
