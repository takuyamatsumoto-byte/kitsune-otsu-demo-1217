/* 共通（実在ニュース版）：選択内容の引き継ぎ（URLのパラメータ）、PC表示の縮小、スマホ表示の判定。外部通信はしません。 */
(function () {
  var q = new URLSearchParams(location.search);
  var sel = {
    wl: WATCHLISTS[q.get("wl")] ? q.get("wl") : DEFAULT_SEL.wl,
    p: PERIODS[q.get("p")] ? q.get("p") : DEFAULT_SEL.p,
    sp: q.get("sp") === "1",          // 通知カットなど、PCでスマホ画面を見せるとき
    fx: q.get("fx") !== "0"           // 紙面送りの演出（0で切る）
  };
  var realPhone = Math.min(screen.width, innerWidth) < 700;
  var mode = realPhone ? "phone" : (sel.sp ? "framed" : "pc");

  window.APP = {
    sel: sel, mode: mode,
    url: function (page, extra) {
      var o = { wl: sel.wl, p: sel.p };
      if (sel.sp) o.sp = "1";
      if (!sel.fx) o.fx = "0";
      for (var k in (extra || {})) o[k] = extra[k];
      var s = new URLSearchParams(o).toString();
      return page + "?" + s;
    },
    /* 公表日で絞り込む：基準日（PAPER.base）から PERIODS[p].days 日前の日付以降、基準日以前 */
    since: function (p) {
      var b = new Date(PAPER.base), d = new Date(b.getTime() - PERIODS[p || sel.p].days * 864e5 + 9 * 36e5);
      return d.toISOString().slice(0, 10);
    },
    inPeriod: function (a, p) {
      var baseDay = new Date(new Date(PAPER.base).getTime() + 9 * 36e5).toISOString().slice(0, 10);
      return a.pub >= APP.since(p) && a.pub <= baseDay;
    },
    articles: function (wl, p) {
      wl = wl || sel.wl; p = p || sel.p;
      return ARTICLES.filter(function (a) { return a.wl === wl && APP.inPeriod(a, p); })
        .sort(function (x, y) { return x.order - y.order || (x.pub < y.pub ? 1 : -1); });
    },
    /* その業界で記事がある、いちばん短い期間（記事がない期間からの案内に使う） */
    periodWithArticles: function (wl) {
      var ks = Object.keys(PERIODS);
      for (var i = 0; i < ks.length; i++) if (APP.articles(wl, ks[i]).length) return ks[i];
      return null;
    },
    pubLab: function (a) { return '<span class="lab l-pub">公表 ' + a.date.replace(/公表$/, "").trim() + '</span>'; },
    edLab: function () { return '<span class="lab l-ed">' + PAPER.label + '</span>'; },
    article: function (id) { return ARTICLES.filter(function (a) { return a.id === id; })[0]; },
    kindLab: function (a) { var k = KIND[a.kind]; return '<span class="lab ' + k[0] + '">' + k[1] + "</span>"; },
    stateLab: function (a) { return '<span class="lab l-' + a.state[0] + '">確認状況：' + a.state[1] + "</span>"; },
    hl: function (t) { return t.replace("[[", '<span class="hl" id="reason">').replace("]]", "</span>"); },
    plain: function (t) { return t.replace("[[", "").replace("]]", ""); }
  };

  document.documentElement.classList.add("m-" + mode);
  function fit() {
    if (mode === "phone") { document.documentElement.style.zoom = ""; return; }
    var z = Math.min(innerWidth / 1920, innerHeight / 1080);
    document.documentElement.style.zoom = z > 0 ? z : 1;
  }
  addEventListener("resize", fit); fit();
  // PC表示は1画面に収める設計なので、ページ全体がずれたら元に戻す（キー操作やページ内検索での意図しないスクロール対策）
  if (mode !== "phone") addEventListener("scroll", function () { if (scrollX || scrollY) scrollTo(0, 0); });
})();
