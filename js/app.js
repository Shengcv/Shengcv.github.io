const getRealPath = (pathname, desc = false) => {
  if (!pathname) {
    pathname = window.location.pathname;
  }
  let names = pathname.split("/");
  if (desc === false) {
    for (let i = names.length - 1; i >= 0; --i) {
      let name = names[i].trim();
      if (name.length > 0 && name !== "/" && name !== "index.html") {
        return name;
      }
    }
  } else {
    for (let i = 0; i < names.length; ++i) {
      let name = names[i].trim();
      if (name.length > 0 && name !== "/" && name !== "index.html") {
        return name;
      }
    }
  }
  return "/";
};
let links = document.querySelectorAll(".nexmoe-list-item");
let rootRealPath = getRealPath(window.location.pathname, true);
if (rootRealPath === "page") {
  rootRealPath = "/";
}
for (let link of links) {
  let linkPath = link.getAttribute("href");
  if (linkPath && getRealPath(linkPath, true) === rootRealPath) {
    link.className = "active nexmoe-list-item mdui-list-item mdui-ripple";
    link.setAttribute("aria-current", "page");
  }
}

$("table")
  .has("img")
  .addClass("nexmoe-album");

/* 抽屉：遮罩、关闭按钮与 Esc 关闭 */
(function () {
  var drawer = document.getElementById("drawer");
  var scrim = document.getElementById("nexmoe-drawer-scrim");
  var closeBtn = document.getElementById("nexmoe-drawer-close");
  if (!drawer || !scrim) return;

  function isOpen() {
    return drawer.classList.contains("mdui-drawer-open");
  }
  function sync() {
    scrim.hidden = !isOpen();
    document.documentElement.classList.toggle("nexmoe-drawer-active", isOpen());
  }
  function requestClose() {
    if (!isOpen()) return;
    if (closeBtn) {
      closeBtn.click();
    } else {
      drawer.classList.remove("mdui-drawer-open");
      sync();
    }
  }
  if (closeBtn) closeBtn.addEventListener("click", function () { /* mdui 自有关闭逻辑 */ });
  scrim.addEventListener("click", requestClose);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" || event.key === "Esc") requestClose();
  });
  new MutationObserver(sync).observe(drawer, { attributes: true, attributeFilter: ["class"] });
  sync();
})();

/* 返回顶部 */
(function () {
  var btn = document.getElementById("nexmoe-back-to-top");
  if (!btn) return;
  var visible = false;
  function update() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    var next = y > 420;
    if (next === visible) return;
    visible = next;
    btn.classList.toggle("is-visible", visible);
    btn.tabIndex = visible ? 0 : -1;
    btn.setAttribute("aria-hidden", visible ? "false" : "true");
  }
  window.addEventListener("scroll", update, { passive: true });
  update();
  btn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();

/* 文章右侧目录：跟随正文滚动高亮（nexmoe-toc-scrollspy） */
(function () {
  var toc = document.querySelector("#nexmoe-content .nexmoe-toc");
  if (!toc) return;
  var links = [].slice.call(toc.querySelectorAll('a[href^="#"]'));
  if (!links.length) return;
  var targets = links.map(function (a) {
    try { return document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); }
    catch (e) { return null; }
  });
  function update() {
    var pos = window.scrollY + 150;
    var idx = -1;
    for (var i = 0; i < targets.length; i++) {
      if (targets[i] && targets[i].getBoundingClientRect().top + window.scrollY <= pos) idx = i;
    }
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
    if (atBottom) idx = links.length - 1;
    links.forEach(function (a, i) { a.classList.toggle("is-active", i === idx); });
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
  links.forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href").slice(1);
      var t = document.getElementById(decodeURIComponent(id));
      if (!t) return;
      e.preventDefault();
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 100, behavior: "smooth" });
      history.replaceState(null, "", "#" + id);
    });
  });
})();

/* nexmoe-toc-reparent: 宽屏把文章目录移到 body，固定在正文右侧空白处 */
(function () {
    var toc = document.querySelector('.nexmoe-post--page .nexmoe-post-right');
    var body = document.querySelector('.nexmoe-post-body');
    if (!toc || !body) return;
    var mq = window.matchMedia('(min-width: 99999px)'); /* 停用浮动目录：目录固定在正文右侧一列吸顶跟随 */
    function place() {
        var article = body.querySelector(':scope > article');
        if (mq.matches) {
            if (toc.parentElement !== document.body) document.body.appendChild(toc);
            toc.classList.add('nexmoe-toc-floating');
        } else {
            toc.classList.remove('nexmoe-toc-floating');
            if (toc.parentElement !== body) body.insertBefore(toc, article || body.firstChild);
        }
    }
    place();
    if (mq.addEventListener) mq.addEventListener('change', place);
    else if (mq.addListener) mq.addListener(place);
})();

/* nexmoe-toc-outside: 把目录放到正文大框外侧右侧（跟随滚动），窄屏回到文内 */
(function () {
    var toc = document.querySelector('.nexmoe-post--page .nexmoe-post-right');
    var postBody = document.querySelector('.nexmoe-post-body');
    var panel = document.querySelector('#nexmoe-content .nexmoe-primary');
    var main = document.querySelector('#nexmoe-content');
    if (!toc || !postBody || !panel || !main) return;

    var DRAWER = 240, GAP = 28, TOC_W = 220, MARGIN = 20, PANEL_LEFT = 40, PANEL_MAX = 1000, BODY_MAX = 1200;

    function restore() {
        document.body.classList.remove('toc-outside');
        toc.classList.remove('nexmoe-toc-outside');
        toc.style.removeProperty('left');
        toc.style.removeProperty('top');
        main.style.removeProperty('width');
        main.style.removeProperty('margin-left');
        if (toc.parentElement !== postBody) {
            var art = postBody.querySelector(':scope > article');
            postBody.insertBefore(toc, art || postBody.firstChild);
        }
    }

    function layout() {
        var vw = window.innerWidth;
        if (vw < 1360) { restore(); return; }
        var cw = document.documentElement.clientWidth;
        var bodyOffset = Math.max(0, (cw - BODY_MAX) / 2);
        var avail = cw - DRAWER - bodyOffset;
        var maxPanel = avail - PANEL_LEFT - GAP - TOC_W - MARGIN * 2;
        var panelW = Math.min(PANEL_MAX, maxPanel);
        if (panelW < 700) { restore(); return; }
        var mainW = panelW + PANEL_LEFT;
        var groupW = mainW + GAP + TOC_W;
        var offset = 0; /* 与首页左缘对齐，不再整体居中偏移 */

        main.style.setProperty('width', mainW + 'px', 'important');
        main.style.setProperty('margin-left', offset + 'px', 'important');
        document.body.classList.add('toc-outside');

        if (toc.parentElement !== document.body) document.body.appendChild(toc);
        toc.classList.add('nexmoe-toc-outside');
        var pr = panel.getBoundingClientRect();
        toc.style.setProperty('left', Math.round(pr.right + GAP) + 'px', 'important');
    }

    layout();
    window.addEventListener('load', layout);
    var raf;
    window.addEventListener('resize', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); });
})();


/* 无标题（无 h1-h6）的文章：隐藏右侧目录区 */
(function () {
    var toc = document.querySelector('.nexmoe-post-right');
    var article = document.querySelector('.nexmoe-post--page article') || document.querySelector('article');
    if (!toc || !article) return;
    if (!article.querySelector('h1,h2,h3,h4,h5,h6')) toc.style.display = 'none';
})();

/* 回到顶部按钮：宽屏放在正文玻璃面板右缘外侧；窄屏放不出去时，改放面板内部右下角（卡片右侧留白里，不压卡片） */
(function () {
    var btn = document.getElementById('nexmoe-back-to-top');
    if (!btn) return;
    var BASE = 44, SMALL = 34, GAP = 18, MIN_RIGHT = 8;
    var size = BASE;
    function setSize(px) {
        size = px;
        btn.style.width = px + 'px';
        btn.style.height = px + 'px';
        btn.style.lineHeight = px + 'px';
    }
    function clearInline() {
        btn.style.right = '';
        btn.style.width = '';
        btn.style.height = '';
        btn.style.lineHeight = '';
        btn.classList.remove('is-inside');
    }
    function positionBackToTop() {
        if (window.innerWidth < 1024) { clearInline(); return; }
        var panel = document.querySelector('#nexmoe-content .nexmoe-primary');
        if (!panel) return;
        var vw = document.documentElement.clientWidth || window.innerWidth;
        var panelRect = panel.getBoundingClientRect();
        var panelRight = panelRect.right;
        var right;

        // 1) 优先完全放到面板外侧
        setSize(BASE);
        right = Math.round(vw - (panelRight + GAP) - BASE);
        if (right >= MIN_RIGHT) {
            btn.classList.remove('is-inside');
            btn.style.right = right + 'px';
            return;
        }
        setSize(SMALL);
        right = Math.round(vw - (panelRight + GAP) - SMALL);
        if (right >= MIN_RIGHT) {
            btn.classList.remove('is-inside');
            btn.style.right = right + 'px';
            return;
        }

        // 2) 窄屏：面板内侧右下角，取「卡片右缘 → 面板右缘」那段留白居中
        var cards = document.querySelectorAll('.nexmoe-posts .nexmoe-post, #nexmoe-content .nexmoe-post--page');
        var cardMax = 0;
        for (var i = 0; i < cards.length; i++) {
            var cr = cards[i].getBoundingClientRect().right;
            if (cr > cardMax) cardMax = cr;
        }
        var strip = panelRight - cardMax;
        btn.classList.add('is-inside');
        if (strip >= SMALL + 6) {
            var left = cardMax + (strip - SMALL) / 2;
            btn.style.right = Math.max(4, Math.round(vw - left - SMALL)) + 'px';
        } else {
            btn.style.right = Math.max(4, Math.round(vw - panelRight + 10)) + 'px';
        }
    }
    var timer = null;
    function schedule() { clearTimeout(timer); timer = setTimeout(positionBackToTop, 120); }
    positionBackToTop();
    window.addEventListener('load', positionBackToTop);
    window.addEventListener('resize', schedule);
})();
