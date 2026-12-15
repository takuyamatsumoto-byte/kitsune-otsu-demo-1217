/* 共通（きつね大津新聞版）：選択内容の引き継ぎ（URLのパラメータ）、PC表示の縮小、スマホ表示の判定。外部通信はしません。 */
(function () {
  var q = new URLSearchParams(location.search);
  var sel = {
    wl: WATCHLISTS[q.get("wl")] ? q.get("wl") : DEFAULT_SEL.wl,
    p: PERIODS[q.get("p")] ? q.get("p") : DEFAULT_SEL.p,
    k: NEWSKINDS[q.get("k")] ? q.get("k") : DEFAULT_SEL.k,   // 見たいニュース：all（企業の発表と関連ニュース）／own（企業の発表）／rel（関連企業・業界）
    sp: q.get("sp") === "1",          // 通知カットなど、PCでスマホ画面を見せるとき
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
    /* 公表日時で絞り込む（PWA版）。基準日時 PAPER.base から PERIODS[p].hours 時間さかのぼった時刻以降、基準日時以前。
       a.pub は "2026-12-07T15:30:00+09:00"（時刻まで確認できた記事）か "2026-10-30"（日付だけ）。
       日付だけの記事は、その日の0:00〜24:00がまるごと期間内のときだけ入れます。「直近24時間」など needTime の期間には入れません。 */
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
    /* 記事がない期間から広げる候補：今より長い期間で、記事がある期間（短い順） */
    widerWithArticles: function (wl, p, k) {
      var ks = Object.keys(PERIODS), i = ks.indexOf(p || sel.p);
      return ks.slice(i + 1).filter(function (x) { return APP.articles(wl, x, k).length; });
    },
    periodWithArticles: function (wl, k) {
      var ks = Object.keys(PERIODS);
      for (var i = 0; i < ks.length; i++) if (APP.articles(wl, ks[i], k).length) return ks[i];
      return null;
    },
    /* 紙面の主記事（紙面と同じ選び方：1カ月より前の「背景を知る記事」を除いた先頭。なければ先頭） */
    mainArticle: function (wl, p, k) {
      var l = APP.articles(wl, p, k), f = l.filter(function (a) { return !APP.isBackground(a); });
      return f[0] || l[0] || null;
    },
    /* 背景を知る記事：基準日時より30日以上前に公表された記事（古い決算など） */
    isBackground: function (a) { return APP.pubMs(a) < new Date(PAPER.base).getTime() - 30 * 864e5; },
    pubShort: function (a) { return a.date.replace(/\s*公表/g, "").replace(/掲載/, "掲載").trim(); },
    condLabel: function (wl, p, k) { var W = WATCHLISTS[wl || sel.wl]; return W.company + "｜" + PERIODS[p || sel.p].name + "｜" + NEWSKINDS[k || sel.k].short; },
    pubLab: function (a) { return '<span class="lab l-pub">公表 ' + a.date.replace(/公表$/, "").trim() + '</span>'; },
    edLab: function () { return '<span class="lab l-ed">' + PAPER.label + '</span>'; },
    article: function (id) { return ARTICLES.filter(function (a) { return a.id === id; })[0]; },
    kindLab: function (a) { var k = KIND[a.kind]; return '<span class="lab ' + k[0] + '">' + k[1] + "</span>"; },
    stateLab: function (a) { return '<span class="lab l-' + a.state[0] + '">確認状況：' + a.state[1] + "</span>"; },
    hl: function (t) { return t.replace("[[", '<span class="hl" id="reason">').replace("]]", "</span>"); },
    plain: function (t) { return t.replace("[[", "").replace("]]", ""); }
  };

  if (window.NO_FIT) return;   // 送信画面（S1）は判定だけ使い、画面の縮小はしない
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
