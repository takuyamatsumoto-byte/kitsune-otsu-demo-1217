/* 共通：選択内容の引き継ぎ（URLのパラメータ）、PC表示の縮小、スマホ表示の判定。外部通信はしません。 */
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
    articles: function () {
      return ARTICLES.filter(function (a) { return a.wl === sel.wl && a.periods.indexOf(sel.p) >= 0; })
        .sort(function (x, y) { return x.order - y.order; });
    },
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
