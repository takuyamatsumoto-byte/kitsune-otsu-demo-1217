/* 図版：記事データの fig（一次資料の数値）から、きつね大津新聞のオリジナル図をSVGで描きます。外部の画像は使いません。
   fig = { type:"bars"|"kpi", title, unit, items:[[ラベル, 数値, 表示文字(任意)]], hi:強調する番号, base:基準線(任意), note, src }
   size: "main"（主記事・記事詳細 16:9）／"thumb"（一覧の小さい図 4:3） */
(function () {
  var NAVY = "#0C2045", NAVY2 = "#5B6F93", GOLD = "#C9A13B", INK = "#111418", META = "#5E6470", BG = "#F6F5F1", RULE = "#DAD7CF";
  var MIN = "'Hiragino Mincho ProN','Yu Mincho',serif", SANS = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif";
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function fmt(v) { var s = Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("ja-JP") : String(v); return s; }
  function txt(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-family="' + (o.f || SANS) + '" font-size="' + (o.s || 16) + '" font-weight="' + (o.w || 400) + '" fill="' + (o.c || INK) + '"' +
      (o.a ? ' text-anchor="' + o.a + '"' : "") + (o.ls ? ' letter-spacing="' + o.ls + '"' : "") + ">" + esc(s) + "</text>";
  }
  function bars(f, W, H, thumb) {
    var padL = thumb ? 18 : 44, padR = thumb ? 18 : 44, top = thumb ? 34 : 118, bottom = thumb ? 40 : 86;
    var n = f.items.length, vals = f.items.map(function (i) { return i[1]; });
    var base = f.base != null ? f.base : 0;
    var mx = Math.max.apply(null, vals.concat([base])), mn = Math.min.apply(null, vals.concat([base]));
    if (f.base != null) { var span = Math.max(mx - base, base - mn) || 1; mx = Math.max(mx, base + span * 0.15); mn = Math.min(mn, base - span * 0.15); }
    if (mx === mn) mx = mn + 1;
    var plotH = H - top - bottom, plotW = W - padL - padR;
    var y = function (v) { return top + (mx - v) / (mx - mn) * plotH; };
    var slot = plotW / n, bw = Math.min(slot * (thumb ? 0.58 : 0.52), thumb ? 70 : 150);
    var s = "";
    // 基準線
    s += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(base) + '" y2="' + y(base) + '" stroke="' + INK + '" stroke-width="' + (thumb ? 1.5 : 2) + '"/>';
    if (f.base != null && !thumb) s += txt(W - padR, y(base) - 8, "基準 " + fmt(base) + (f.baseLab || ""), { s: 15, c: META, a: "end" });
    f.items.forEach(function (it, i) {
      var cx = padL + slot * (i + 0.5), v = it[1], y0 = y(base), y1 = y(v), hi = i === f.hi;
      var col = hi ? GOLD : (thumb ? NAVY2 : NAVY);
      if (!hi && !thumb && f.hi != null) col = NAVY2;
      s += '<rect x="' + (cx - bw / 2) + '" y="' + Math.min(y0, y1) + '" width="' + bw + '" height="' + Math.max(2, Math.abs(y1 - y0)) + '" fill="' + col + '"/>';
      if (!thumb) {
        var lab = it[2] || (fmt(v) + (f.unit || ""));
        var ly = v >= base ? y1 - 12 : y1 + 30;
        s += txt(cx, ly, lab, { s: hi ? 30 : 22, w: 700, c: hi ? INK : NAVY, a: "middle", f: hi ? MIN : SANS });
        s += txt(cx, H - bottom + 34, it[0], { s: 18, c: hi ? INK : META, w: hi ? 700 : 400, a: "middle" });
      } else if (n <= 8) {
        s += txt(cx, H - 14, it[0].length > 6 ? it[0].slice(0, 6) : it[0], { s: 15, c: META, a: "middle" });
      }
    });
    return s;
  }
  function kpi(f, W, H, thumb) {
    var n = f.items.length, s = "", colW = (W - (thumb ? 24 : 88)) / n;
    f.items.forEach(function (it, i) {
      var x = (thumb ? 12 : 44) + colW * i, hi = i === (f.hi || 0);
      if (i) s += '<line x1="' + x + '" x2="' + x + '" y1="' + (thumb ? 46 : 150) + '" y2="' + (H - (thumb ? 30 : 90)) + '" stroke="' + RULE + '" stroke-width="2"/>';
      var cx = x + colW / 2;
      if (thumb) {
        if (i === (f.hi || 0)) { s += txt(W / 2, H / 2 + 22, it[2] || fmt(it[1]), { s: 50, w: 700, f: MIN, a: "middle", c: INK }); }
      } else {
        s += txt(cx, H / 2 + 26, it[2] || fmt(it[1]) + (f.unit || ""), { s: hi ? 66 : 50, w: 700, f: MIN, a: "middle", c: hi ? INK : NAVY });
        if (hi) s += '<rect x="' + (cx - 48) + '" y="' + (H / 2 + 50) + '" width="96" height="5" fill="' + GOLD + '"/>';
        s += txt(cx, H / 2 + 92, it[0], { s: 20, c: META, a: "middle" });
      }
    });
    return s;
  }
  window.FIG = function (a, size) {
    var f = a.fig; if (!f) return "";
    var thumb = size === "thumb", W = thumb ? 320 : 960, H = thumb ? 240 : 540;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(f.title + "（" + (f.src || "") + "）") + '">';
    s += '<rect width="' + W + '" height="' + H + '" fill="' + BG + '"/>';
    if (!thumb) {
      s += '<rect x="44" y="40" width="6" height="34" fill="' + GOLD + '"/>';
      s += txt(62, 68, f.title, { s: 28, w: 700, f: MIN, c: INK });
      if (f.sub) s += txt(62, 100, f.sub, { s: 17, c: META });
      s += txt(44, H - 26, "図：きつね大津新聞（出典 " + (f.src || a.src) + "）", { s: 15, c: META });
    } else {
      s += '<rect x="12" y="12" width="4" height="16" fill="' + GOLD + '"/>' + txt(22, 26, f.short || f.title.slice(0, 13), { s: 15, w: 700, c: INK });
    }
    s += f.type === "kpi" ? kpi(f, W, H, thumb) : bars(f, W, H, thumb);
    return s + "</svg>";
  };
})();
/* 写真（v10）：記事データの photo があれば写真、なければ上の図版（FIG）を使います。
   photo = { base:"photos/a4_wafer", widths:[320,640,1200], kind:"image"（イメージ写真）|"official"（許諾を得た公式写真）,
             alt, cap（短い説明）, note（イメージ写真の注記）, credit, license, licUrl, srcUrl, mod（加工の内容） }
   画像は photos/ に「名前-幅.webp」と「名前-640.jpg」（WebPが使えない端末用）を置きます。枠の縦横比はCSSで先に決まるので、読み込みの前後で文字やボタンは動きません。 */
(function () {
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  window.PHOTO = function (a, size) {
    var p = a.photo; if (!p) return "";
    var thumb = size === "thumb";
    var srcset = p.widths.map(function (w) { return p.base + "-" + w + ".webp " + w + "w"; }).join(", ");
    var sizes = thumb ? "(max-width: 699px) 104px, 300px" : "(max-width: 699px) 100vw, 1100px";
    return '<picture><source type="image/webp" srcset="' + srcset + '" sizes="' + sizes + '">' +
      '<img src="' + p.base + '-640.jpg" alt="' + esc(p.alt) + '" width="1600" height="900" decoding="async"' + (thumb ? ' loading="lazy"' : ' fetchpriority="high"') + '></picture>' +
      (p.kind === "image" ? '<span class="phbadge">' + (thumb ? "イメージ" : "イメージ写真") + "</span>" : "");
  };
  /* 写真の下の説明。short：紙面の主記事（1行）、それ以外：記事詳細（説明・注記・クレジット・ライセンス） */
  window.PHOTOCAP = function (a, short) {
    var p = a.photo; if (!p) return "";
    var cr = p.credit + "（" + (p.licUrl ? '<a href="' + p.licUrl + '" target="_blank" rel="noopener">' + p.license + "</a>" : p.license) + "）";
    if (short) return '<figcaption class="phcap s">' + (p.kind === "image" ? "<b>イメージ写真</b>・" + p.short + "　" : "") + "<span>" + p.credit + "／" + p.license + "</span></figcaption>";
    return '<figcaption class="phcap"><span class="c">' + p.cap + "</span>" + (p.kind === "image" ? '<span class="n">' + p.note + "</span>" : "") +
      '<span class="cr">' + cr + (p.mod ? "・" + p.mod : "") + (p.srcUrl ? '　<a href="' + p.srcUrl + '" target="_blank" rel="noopener">掲載元</a>' : "") + "</span></figcaption>";
  };
})();
