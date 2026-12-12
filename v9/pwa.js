/* きつね大津新聞（収録用）PWAの補助：サービスワーカーの登録、オフライン表示、端末に追加する方法の案内。
   手順の表記は公式資料に合わせています（2026年12月11日確認）：
   - iPhone（iOS 26）：support.apple.com/ja-jp/guide/iphone/iphea86e5236/26/ios
   - iPhone（iOS 18）：support.apple.com/ja-jp/guide/iphone/iph42ab2f3a7/18.0/ios/18.0
   - iPhoneのChrome／PCのChrome：support.google.com/chrome/answer/9658361?hl=ja
   - Edge：learn.microsoft.com/ja-jp/microsoft-edge/progressive-web-apps/ux
   - MacのSafari：support.apple.com/ja-jp/guide/safari/ibrw9e991864/mac
   - Firefox（PC）はマニフェストによるインストールに対応していません（MDN） */
(function () {
  var APP_VERSION = "20261212-1508";
  if (APP_VERSION.indexOf("__") === 0) APP_VERSION = "ローカル確認用";
  var html = document.documentElement;
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (standalone) html.classList.add("is-app");

  /* サービスワーカー（https または localhost のときだけ） */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(function (reg) {
        reg.update().catch(function () {});
      }).catch(function () {});
    });
  }

  /* オフライン表示 */
  function net() {
    html.classList.toggle("is-offline", !navigator.onLine);
    var b = document.getElementById("offbar");
    if (!navigator.onLine && !b) {
      b = document.createElement("div"); b.id = "offbar"; b.className = "offbar";
      b.textContent = "オフラインです。保存済みの紙面・記事・点検メモは使えます。公式資料（外部サイト）は開けないので、画面の資料名・該当箇所・確認済みの要約で確かめてください。";
      document.body.appendChild(b);
    } else if (navigator.onLine && b) b.remove();
  }
  addEventListener("online", net); addEventListener("offline", net);
  addEventListener("DOMContentLoaded", net);

  /* 端末に追加する方法 */
  var deferred = null;
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; render(); });
  addEventListener("appinstalled", function () { deferred = null; render(); });

  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var iosVer = (ua.match(/OS (\d+)_/) || [])[1] | 0;
  var isEdge = /Edg\//.test(ua), isFirefox = /Firefox|FxiOS/.test(ua), isCriOS = /CriOS/.test(ua);
  var isChrome = /Chrome\//.test(ua) && !isEdge && !/OPR\//.test(ua);
  var isMacSafari = !isIOS && /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg/.test(ua);

  function steps() {
    if (isIOS && isCriOS) return { t: "iPhoneのChromeで追加する", s: ["アドレスバーの右にある共有ボタンをタップ", "「ホーム画面に追加」をタップ", "「追加」をタップ"] };
    if (isIOS && iosVer >= 26) return { t: "iPhoneのSafariで追加する（iOS 26）", s: [
      "画面下の「…」（その他）をタップし、「共有」をタップ（タブの配置が「下」「上」のときは共有ボタンを直接タップ）",
      "下にスクロールして「ホーム画面に追加」をタップ（見当たらないときは、いちばん下の「アクションを編集」から追加）",
      "「Webアプリとして開く」がオンになっていることを確かめる",
      "右上の「追加」をタップ"] };
    if (isIOS) return { t: "iPhoneのSafariで追加する", s: [
      "画面下のメニューバーにある共有ボタン（□に↑）をタップ",
      "下にスクロールして「ホーム画面に追加」をタップ（見当たらないときは「アクションを編集」から追加）",
      "名前が「きつね大津新聞」になっていることを確かめ、右上の「追加」をタップ"] };
    if (isMacSafari) return { t: "MacのSafariで追加する", s: ["ツールバーの共有ボタン（またはメニューの「ファイル」）から「Dockに追加」を選ぶ", "名前を確かめて「追加」をクリック"] };
    if (isEdge) return { t: "Edgeで追加する", s: ["アドレスバーに出る「利用可能なアプリ」アイコンをクリック", "「インストール」をクリック"] };
    if (isChrome) return { t: "Chromeで追加する", s: ["アドレスバー右のインストールアイコンをクリック", "表示がないときは、右上の「その他」（︙）→「キャスト、保存、共有」→「ページをアプリとしてインストール」", "「インストール」をクリック"] };
    if (isFirefox) return { t: "Firefoxでは追加できません", s: ["FirefoxはWebアプリの追加に対応していません。このURLのままブラウザで使うか、Chrome・Edge・Safariで開いて追加してください"] };
    return { t: "端末に追加する", s: ["ブラウザのメニューにある「ホーム画面に追加」「アプリとしてインストール」などを選んでください。追加しなくても、このURLのまま使えます"] };
  }

  function modal() {
    var st = steps(), m = document.createElement("div");
    m.className = "pwamodal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = '<div class="pwabox"><div class="pwah">' + st.t + '</div><ol>' + st.s.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ol>' +
      '<p class="pwan">追加すると、ホーム画面（PCはアプリ一覧）の「きつね大津新聞」から、本番の初期紙面（アドバンテスト・直近1カ月）で起動します。追加しなくても、共有URLをそのまま開けば使えます。' +
      (isIOS ? '<br>※ホーム画面のアプリはSafariとは別に保存されます。追加したら一度アプリで開き、紙面・記事・点検メモを表示しておくと、電波がなくても使えます。' : '') + '</p>' +
      '<button type="button" class="pwaclose">閉じる</button></div>';
    m.addEventListener("click", function (e) { if (e.target === m || e.target.className === "pwaclose") m.remove(); });
    document.body.appendChild(m);
  }

  function render() {
    [].forEach.call(document.querySelectorAll(".pwaslot"), function (el) {
      if (standalone) { el.innerHTML = '<span class="pwaver">アプリで起動中｜版 ' + APP_VERSION + '</span>'; return; }
      el.innerHTML = '<button type="button" class="pwabtn mi">' + (deferred ? "アプリとして追加" : "アプリの追加方法") + '<small>' + (isIOS ? "ホーム画面に追加" : "PCのアプリ一覧に追加") + '</small></button><span class="pwaver">版 ' + APP_VERSION + '</span>';
      el.querySelector(".pwabtn").onclick = function () {
        if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; render(); }); }
        else modal();
      };
    });
  }
  addEventListener("DOMContentLoaded", render);
  window.PWA = { version: APP_VERSION, standalone: standalone, steps: steps, render: render };
})();
