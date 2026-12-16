
(function () {
  var q = new URLSearchParams(location.search);
  var sel = {
    wl: WATCHLISTS[q.get("wl")] ? q.get("wl") : DEFAULT_SEL.wl,
    p: PERIODS[q.get("p")] ? q.get("p") : DEFAULT_SEL.p,
    k: NEWSKINDS[q.get("k")] ? q.get("k") : DEFAULT_SEL.k,
    sp: q.get("sp") === "1",
    fx: q.get("fx") !== "0"           // 紙面送りの演出（0で切る）
  };
  var realPhone = Math.min(screen.width, innerWidth) < 700;
  var mode = realPhone ? "phone" : (sel.sp ? "framed" : "pc");

  window.APP = {
    sel: sel, mode: mode,
    url: function (page, extra) {
      var o = { wl: sel.wl, p: sel.p, k: sel.k };
      if (sel.sp) o.sp = "1";
      if (!sel.fx) o.fx = "0";
      for (var k in (extra || {})) o[k] = extra[k];
      var s = new URLSearchParams(o).toString();
      return page + "?" + s;
    },
    
    t0: function (p) { return new Date(PAPER.base).getTime() - PERIODS[p || sel.p].hours * 36e5; },
    hasTime: function (a) { return /T\d\d:\d\d/.test(a.pub); },
    pubMs: function (a) { return new Date(APP.hasTime(a) ? a.pub : a.pub + "T00:00:00+09:00").getTime(); },
    inPeriod: function (a, p) {
      p = p || sel.p; var base = new Date(PAPER.base).getTime(), from = APP.t0(p);
      if (APP.hasTime(a)) { var t = APP.pubMs(a); return t >= from && t <= base; }
      if (PERIODS[p].needTime) return false;
      var s0 = APP.pubMs(a), s1 = s0 + 864e5;
      return s0 >= from && s1 <= base + 864e5 && s0 <= base;
    },
    sinceLabel: function (p) {
      var d = new Date(APP.t0(p) + 9 * 36e5);
      return (d.getUTCMonth() + 1) + "月" + d.getUTCDate() + "日 " + d.getUTCHours() + ":" + ("0" + d.getUTCMinutes()).slice(-2);
    },
    kindOk: function (a, k) { k = k || sel.k; return k === "all" || a.src2 === k; },
    articles: function (wl, p, k) {
      wl = wl || sel.wl; p = p || sel.p; k = k || sel.k;
      return ARTICLES.filter(function (a) { return a.wl === wl && APP.inPeriod(a, p) && APP.kindOk(a, k); })
        .sort(function (x, y) { return x.order - y.order || APP.pubMs(y) - APP.pubMs(x); });
    },
    
    widerWithArticles: function (wl, p, k) {
      var ks = Object.keys(PERIODS), i = ks.indexOf(p || sel.p);
      return ks.slice(i + 1).filter(function (x) { return APP.articles(wl, x, k).length; });
    },
    periodWithArticles: function (wl, k) {
      var ks = Object.keys(PERIODS);
      for (var i = 0; i < ks.length; i++) if (APP.articles(wl, ks[i], k).length) return ks[i];
      return null;
    },
    
    mainArticle: function (wl, p, k) {
      var l = APP.articles(wl, p, k), f = l.filter(function (a) { return !APP.isBackground(a); });
      return f[0] || l[0] || null;
    },
    
    isBackground: function (a) { return APP.pubMs(a) < new Date(PAPER.base).getTime() - 30 * 864e5; },
    pubShort: function (a) { return APP.dateFull(a).replace(/^(公表|更新|掲載) /, ""); },
    
    dateFull: function (a) {
      var lab = /更新/.test(a.date) ? "更新" : /掲載/.test(a.date) ? "掲載" : "公表";
      return lab + " " + a.date.replace(/（日付のみ）/g, "").replace(/\s*(公表|更新|掲載)/g, "").replace(/(）)(\d)/, "$1 $2").replace(/時間(\d)/, "時間 $1").trim();
    },
    condLabel: function (wl, p, k) { var W = WATCHLISTS[wl || sel.wl]; return W.company + "｜" + PERIODS[p || sel.p].name + "｜" + NEWSKINDS[k || sel.k].short; },
    pubLab: function (a) { return '<span class="lab l-pub">公表 ' + a.date.replace(/公表$/, "").trim() + '</span>'; },
    edLab: function () { return '<span class="lab l-ed">' + PAPER.label + '</span>'; },
    article: function (id) { return ARTICLES.filter(function (a) { return a.id === id; })[0]; },
    kindLab: function (a) { var k = KIND[a.kind]; return '<span class="lab ' + k[0] + '">' + k[1] + "</span>"; },
    stateLab: function (a) { return '<span class="lab l-' + a.state[0] + '">確認状況：' + a.state[1] + "</span>"; },
    hl: function (t) { return t.replace("[[", '<span class="hl" id="reason">').replace("]]", "</span>"); },
    plain: function (t) { return t.replace("[[", "").replace("]]", ""); }
  };

  if (window.NO_FIT) return;
  document.documentElement.classList.add("m-" + mode);
  function fit() {
    if (mode === "phone") { document.documentElement.style.zoom = ""; return; }
    var z = Math.min(innerWidth / 1920, innerHeight / 1080);
    document.documentElement.style.zoom = z > 0 ? z : 1;
  }
  addEventListener("resize", fit); fit();

  if (mode !== "phone") addEventListener("scroll", function () { if (scrollX || scrollY) scrollTo(0, 0); });
})();
