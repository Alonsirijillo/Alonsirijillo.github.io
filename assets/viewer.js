/* Corso4 in-page viewer.
   Project PDFs (.dl links), gallery images and hero images open over the page instead of a new tab.
   Mouse wheel zooms around the cursor, drag pans, pinch zooms on touch screens.
   PDFs render with PDF.js 3.11.174 (Apache-2.0), hosted in assets/vendor/pdfjs and loaded on first use.
   Ctrl/Cmd/Shift/middle click keeps the browser default. */
(function () {
  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/viewer\.js(\?.*)?$/, '') : '/assets/';
  var PDFJS = base + 'vendor/pdfjs/pdf.min.js';
  var WORKER = base + 'vendor/pdfjs/pdf.worker.min.js';
  var MAXZ = 8;
  var L = {
    en: { dl: 'Download', close: 'Close', load: 'Loading…', err: 'The preview could not load.', open: 'Open the PDF', prev: 'Previous', next: 'Next', page: 'Page', of: 'of', hint: 'Scroll to zoom · drag to move', reset: 'Fit' },
    es: { dl: 'Descargar', close: 'Cerrar', load: 'Cargando…', err: 'No se pudo cargar la vista previa.', open: 'Abrir el PDF', prev: 'Anterior', next: 'Siguiente', page: 'Página', of: 'de', hint: 'Rueda del mouse para ampliar · arrastra para mover', reset: 'Ajustar' },
    it: { dl: 'Scarica', close: 'Chiudi', load: 'Caricamento…', err: "Impossibile caricare l'anteprima.", open: 'Apri il PDF', prev: 'Precedente', next: 'Successiva', page: 'Pagina', of: 'di', hint: 'Rotella del mouse per ingrandire · trascina per spostare', reset: 'Adatta' }
  };
  var T = L[(document.documentElement.lang || 'en').slice(0, 2)] || L.en;

  var css = '' +
    '.vw{position:fixed;inset:0;z-index:1000;background:rgba(10,12,18,.94);display:flex;flex-direction:column;opacity:0;transition:opacity .2s;touch-action:none}' +
    '.vw.on{opacity:1}' +
    '.vw-bar{display:flex;align-items:center;gap:10px;padding:12px 16px;color:#fff;font:500 .95rem/1.3 Inter,system-ui,sans-serif;flex-shrink:0;position:relative;z-index:2}' +
    '.vw-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.85}' +
    '.vw-b{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);color:#fff;background:rgba(10,12,18,.4);font:inherit;cursor:pointer;text-decoration:none;white-space:nowrap}' +
    '.vw-b:hover{background:rgba(255,255,255,.14)}' +
    '.vw-b[disabled]{opacity:.35;cursor:default}' +
    '.vw-r{width:40px;padding:0;justify-content:center;font-size:1.3rem;line-height:1}' +
    '.vw-stage{flex:1;position:relative;overflow:hidden;cursor:zoom-in;user-select:none;-webkit-user-select:none}' +
    '.vw-stage.zoomed{cursor:grab}.vw-stage.drag{cursor:grabbing}' +
    '.vw-item{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;background:#fff;border-radius:4px;box-shadow:0 10px 40px rgba(0,0,0,.45)}' +
    '.vw-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#cfd6e4;font:400 .95rem Inter,system-ui,sans-serif;text-align:center;padding:20px}' +
    '.vw-msg a{color:#fff;margin-left:6px}' +
    '.vw-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:48px;height:48px;padding:0;justify-content:center;font-size:1.6rem}' +
    '.vw-nav.p{left:14px}.vw-nav.n{right:14px}' +
    '.vw-foot{display:flex;align-items:center;justify-content:center;gap:14px;padding:10px 16px 14px;color:#aab3c5;font:400 .82rem Inter,system-ui,sans-serif;flex-shrink:0;min-height:20px}' +
    '.vw-cnt{color:#fff;font-weight:500}' +
    '.hero-img img.vw-z{cursor:zoom-in}' +
    '@media (max-width:560px){.vw-b span{display:none}.vw-bar{padding:10px}.vw-nav{width:40px;height:40px}.vw-hint{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var box, stage, item, msgEl, cntEl, prevB, nextB, titleEl, lastFocus, pushed = false, pdfjsP;
  var s = 1, tx = 0, ty = 0, fitW = 0, fitH = 0, natW = 0, natH = 0;
  var list = [], idx = 0, mode = '', pdf = null, token = 0;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function loadPdfjs() {
    if (pdfjsP) return pdfjsP;
    pdfjsP = new Promise(function (res, rej) {
      if (window.pdfjsLib) return res(window.pdfjsLib);
      var sc = document.createElement('script'); sc.src = PDFJS; sc.async = true;
      sc.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER; res(window.pdfjsLib); };
      sc.onerror = function () { pdfjsP = null; rej(new Error('pdfjs')); };
      document.head.appendChild(sc);
    });
    return pdfjsP;
  }

  /* zoom and pan */
  function apply() { if (item) item.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')'; stage.classList.toggle('zoomed', s > 1.001); }
  function clamp() {
    var W = stage.clientWidth, H = stage.clientHeight, w = fitW * s, h = fitH * s;
    tx = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, tx));
    ty = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, ty));
  }
  function fit() {
    if (!item || !natW) return;
    var W = stage.clientWidth - 24, H = stage.clientHeight - 24, r = Math.min(W / natW, H / natH);
    fitW = natW * r; fitH = natH * r;
    item.style.width = fitW + 'px'; item.style.height = fitH + 'px';
    s = 1; clamp(); apply();
  }
  function zoomAt(f, cx, cy) {
    var ns = Math.min(MAXZ, Math.max(1, s * f));
    if (ns === s || !item) return;
    tx = cx - (cx - tx) * (ns / s); ty = cy - (cy - ty) * (ns / s); s = ns; clamp(); apply();
  }

  function build(title, dlHref, hasNav) {
    lastFocus = document.activeElement;
    box = el('div', 'vw'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title || document.title);
    var bar = el('div', 'vw-bar');
    titleEl = el('div', 'vw-t', title);
    var rs = el('button', 'vw-b'); rs.type = 'button'; rs.innerHTML = '⤢ <span>' + T.reset + '</span>'; rs.addEventListener('click', fit);
    bar.appendChild(titleEl); bar.appendChild(rs);
    if (dlHref) { var dl = el('a', 'vw-b'); dl.href = dlHref; dl.setAttribute('download', ''); dl.innerHTML = '↓ <span>' + T.dl + '</span>'; bar.appendChild(dl); }
    var x = el('button', 'vw-b vw-r', '×'); x.type = 'button'; x.setAttribute('aria-label', T.close); x.addEventListener('click', close);
    bar.appendChild(x);
    stage = el('div', 'vw-stage');
    var foot = el('div', 'vw-foot'); cntEl = el('span', 'vw-cnt'); foot.appendChild(cntEl); foot.appendChild(el('span', 'vw-hint', T.hint));
    box.appendChild(bar); box.appendChild(stage); box.appendChild(foot);
    prevB = nextB = null;
    if (hasNav) {
      prevB = el('button', 'vw-b vw-nav p', '‹'); prevB.type = 'button'; prevB.setAttribute('aria-label', T.prev); prevB.addEventListener('click', function () { go(-1); });
      nextB = el('button', 'vw-b vw-nav n', '›'); nextB.type = 'button'; nextB.setAttribute('aria-label', T.next); nextB.addEventListener('click', function () { go(1); });
      stage.appendChild(prevB); stage.appendChild(nextB);
    }
    bindStage();
    document.body.appendChild(box);
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { box.classList.add('on'); });
    x.focus();
    try { history.pushState({ vw: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
  }
  function close(fromPop) {
    if (!box) return;
    var b = box; box = null; token++; pdf = null; item = null;
    b.classList.remove('on'); setTimeout(function () { b.remove(); }, 200);
    document.documentElement.style.overflow = '';
    if (pushed && fromPop !== true) { pushed = false; try { history.back(); } catch (e) {} }
    pushed = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function setItem(node, w, h) {
    if (item) item.remove();
    if (msgEl) { msgEl.remove(); msgEl = null; }
    item = node; item.classList.add('vw-item'); natW = w; natH = h;
    stage.insertBefore(item, stage.firstChild); fit();
  }
  function message(html) { if (msgEl) msgEl.remove(); msgEl = el('div', 'vw-msg'); msgEl.innerHTML = html; stage.appendChild(msgEl); }
  function navState(n, total) {
    cntEl.textContent = total > 1 ? (mode === 'pdf' ? T.page + ' ' + n + ' ' + T.of + ' ' + total : n + ' / ' + total) : '';
    if (prevB) { prevB.style.display = nextB.style.display = total > 1 ? '' : 'none'; prevB.disabled = n <= 1; nextB.disabled = n >= total; }
  }

  function bindStage() {
    var pts = {}, last = null, pinch = null, moved = false, downX = 0, downType = '';
    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = stage.getBoundingClientRect(), d = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      zoomAt(Math.exp(-d * 0.0018), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.vw-nav')) return;
      try { stage.setPointerCapture(e.pointerId); } catch (er) {}
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var k = Object.keys(pts);
      if (k.length === 1) { moved = false; downX = e.clientX; downType = e.pointerType; }
      if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; last = null; moved = true; }
      else { last = { x: e.clientX, y: e.clientY }; if (s > 1.001) stage.classList.add('drag'); }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var k = Object.keys(pts), r = stage.getBoundingClientRect();
      if (pinch && k.length === 2) {
        var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch.d > 0) zoomAt(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        pinch.d = d;
      } else if (last) {
        var dx = e.clientX - last.x, dy = e.clientY - last.y;
        if (Math.abs(e.clientX - downX) > 4 || Math.abs(dy) > 4) moved = true;
        if (s > 1.001) { tx += dx; ty += dy; clamp(); apply(); }
        last = { x: e.clientX, y: e.clientY };
      }
    });
    function up(e) {
      var single = Object.keys(pts).length === 1 && !pinch;
      delete pts[e.pointerId]; stage.classList.remove('drag');
      if (Object.keys(pts).length < 2) pinch = null;
      if (!Object.keys(pts).length) last = null;
      var dx = e.clientX - downX;
      if (single && s <= 1.001 && downType !== 'mouse' && Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
    }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('click', function (e) { if (!moved && e.target === stage && s <= 1.001) close(); });
  }

  function go(d) {
    var total = mode === 'pdf' ? (pdf ? pdf.numPages : 1) : list.length, n = idx + d;
    if (n < 0 || n >= total) return;
    idx = n; if (mode === 'pdf') showPage(); else showImage();
  }
  function showImage() {
    var it = list[idx], my = ++token;
    titleEl.textContent = it.alt || document.title;
    navState(idx + 1, list.length);
    message(T.load);
    var img = new Image(); img.alt = it.alt || ''; img.draggable = false;
    img.onload = function () { if (my === token && box) setItem(img, img.naturalWidth, img.naturalHeight); };
    img.onerror = function () { if (my === token && box) message(T.err); };
    img.src = it.href;
  }
  function showPage() {
    var my = ++token, n = idx + 1;
    navState(n, pdf.numPages);
    message(T.load);
    pdf.getPage(n).then(function (page) {
      if (my !== token) return;
      var v1 = page.getViewport({ scale: 1 });
      var W = stage.clientWidth - 24, H = stage.clientHeight - 24, r = Math.min(W / v1.width, H / v1.height);
      var dpr = Math.min(window.devicePixelRatio || 1, 2), sc = r * dpr * 3;
      if (v1.width * sc > 4800) sc = 4800 / v1.width;
      var vp = page.getViewport({ scale: sc });
      var c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      return page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () {
        if (my === token && box) setItem(c, v1.width, v1.height);
      });
    }).catch(function () { if (my === token && box) message(T.err); });
  }
  function openPdf(href) {
    var h1 = document.querySelector('h1');
    mode = 'pdf'; idx = 0; pdf = null;
    build((h1 ? h1.textContent : document.title) + ' · PDF', href, true);
    navState(1, 1); message(T.load);
    var my = token;
    loadPdfjs().then(function (lib) { return lib.getDocument(href).promise; }).then(function (doc) {
      if (!box || my !== token) return; pdf = doc; showPage();
    }).catch(function () {
      if (box && my === token) message(T.err + '<a href="' + href + '" target="_blank" rel="noopener">' + T.open + '</a>');
    });
  }
  function openImages(items, start) {
    mode = 'img'; list = items; idx = start;
    build('', null, items.length > 1);
    showImage();
  }

  var IMG = /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i;
  function galleryItems(a) {
    var out = [], pos = 0;
    [].forEach.call(a.closest('.gallery').querySelectorAll('a[href]'), function (x) {
      if (!IMG.test(x.getAttribute('href'))) return;
      if (x === a) pos = out.length;
      var im = x.querySelector('img'); out.push({ href: x.href, alt: im ? im.alt : '' });
    });
    return { items: out, pos: pos };
  }
  document.addEventListener('click', function (e) {
    if (box || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target.closest ? e.target : null; if (!t) return;
    var hero = t.closest('.hero-img img');
    if (hero && !hero.closest('a')) { e.preventDefault(); openImages([{ href: hero.currentSrc || hero.src, alt: hero.alt }], 0); return; }
    var a = t.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.classList.contains('dl') && /\.pdf(\?|#|$)/i.test(href)) { e.preventDefault(); openPdf(a.href); }
    else if (a.closest('.gallery') && IMG.test(href)) { e.preventDefault(); var g = galleryItems(a); openImages(g.items, g.pos); }
  });
  [].forEach.call(document.querySelectorAll('.hero-img img'), function (im) { if (!im.closest('a')) im.classList.add('vw-z'); });
  document.addEventListener('keydown', function (e) {
    if (!box) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === '+' || e.key === '=') zoomAt(1.25, stage.clientWidth / 2, stage.clientHeight / 2);
    else if (e.key === '-') zoomAt(0.8, stage.clientWidth / 2, stage.clientHeight / 2);
    else if (e.key === '0') fit();
  });
  window.addEventListener('resize', function () { if (item) fit(); });
  window.addEventListener('popstate', function () { if (box) { pushed = false; close(true); } });
})();
