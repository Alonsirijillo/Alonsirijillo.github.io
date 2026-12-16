/* In-page viewer: opens project PDFs and gallery images over the page instead of a new tab.
   PDFs are rendered with PDF.js (loaded on first use). Ctrl/Cmd/middle click keeps the browser default. */
(function () {
  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/viewer\.js(\?.*)?$/, '') : '/assets/';
  var PDFJS = base + 'vendor/pdfjs/pdf.min.js';      /* PDF.js 3.11.174, Apache-2.0 */
  var WORKER = base + 'vendor/pdfjs/pdf.worker.min.js';
  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var T = {
    en: { dl: 'Download', close: 'Close', load: 'Loading…', err: 'The preview could not load.', open: 'Open the PDF', zoom: 'Click the image to zoom' },
    es: { dl: 'Descargar', close: 'Cerrar', load: 'Cargando…', err: 'No se pudo cargar la vista previa.', open: 'Abrir el PDF', zoom: 'Haz clic en la imagen para ampliar' },
    it: { dl: 'Scarica', close: 'Chiudi', load: 'Caricamento…', err: "Impossibile caricare l'anteprima.", open: 'Apri il PDF', zoom: "Clicca sull'immagine per ingrandire" }
  }[lang] || null;
  if (!T) T = { dl: 'Download', close: 'Close', load: 'Loading…', err: 'The preview could not load.', open: 'Open the PDF', zoom: 'Click the image to zoom' };

  var css = '' +
    '.vw{position:fixed;inset:0;z-index:1000;background:rgba(10,12,18,.92);display:flex;flex-direction:column;opacity:0;transition:opacity .2s}' +
    '.vw.on{opacity:1}' +
    '.vw-bar{display:flex;align-items:center;gap:12px;padding:12px 16px;color:#fff;font:500 .95rem/1.3 Inter,system-ui,sans-serif;flex-shrink:0}' +
    '.vw-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.85}' +
    '.vw-b{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);color:#fff;background:transparent;font:inherit;cursor:pointer;text-decoration:none}' +
    '.vw-b:hover{background:rgba(255,255,255,.12)}' +
    '.vw-x{width:40px;height:40px;padding:0;justify-content:center;font-size:1.4rem;line-height:1}' +
    '.vw-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:8px 16px 32px;display:flex;flex-direction:column;align-items:center;gap:16px}' +
    '.vw-body canvas{max-width:100%;height:auto;background:#fff;box-shadow:0 8px 30px rgba(0,0,0,.4);border-radius:4px}' +
    '.vw-body img{max-width:100%;max-height:calc(100vh - 110px);object-fit:contain;cursor:zoom-in;border-radius:6px;background:#fff}' +
    '.vw-body.z{align-items:flex-start}' +
    '.vw-body.z img{max-width:none;max-height:none;width:auto;cursor:zoom-out}' +
    '.vw-msg{color:#cfd6e4;font:400 .95rem Inter,system-ui,sans-serif;margin-top:20vh;text-align:center}' +
    '.vw-msg a{color:#fff}' +
    '.vw-hint{color:#aab3c5;font:400 .8rem Inter,system-ui,sans-serif}' +
    '@media (max-width:560px){.vw-b span{display:none}.vw-bar{padding:10px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var box = null, lastFocus = null, pushed = false, pdfjsP = null;

  function loadPdfjs() {
    if (pdfjsP) return pdfjsP;
    pdfjsP = new Promise(function (res, rej) {
      if (window.pdfjsLib) return res(window.pdfjsLib);
      var s = document.createElement('script'); s.src = PDFJS; s.async = true;
      s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER; res(window.pdfjsLib); };
      s.onerror = function () { pdfjsP = null; rej(new Error('pdfjs')); };
      document.head.appendChild(s);
    });
    return pdfjsP;
  }

  function build(title, href, isPdf) {
    lastFocus = document.activeElement;
    box = document.createElement('div'); box.className = 'vw'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
    var bar = document.createElement('div'); bar.className = 'vw-bar';
    var t = document.createElement('div'); t.className = 'vw-t'; t.textContent = title;
    var dl = document.createElement('a'); dl.className = 'vw-b'; dl.href = href; dl.setAttribute('download', ''); dl.innerHTML = '↓ <span>' + T.dl + '</span>';
    var x = document.createElement('button'); x.className = 'vw-b vw-x'; x.type = 'button'; x.setAttribute('aria-label', T.close); x.textContent = '×';
    x.addEventListener('click', close);
    bar.appendChild(t); if (isPdf) bar.appendChild(dl); bar.appendChild(x);
    var body = document.createElement('div'); body.className = 'vw-body';
    body.addEventListener('click', function (e) { if (e.target === body) close(); });
    box.appendChild(bar); box.appendChild(body);
    document.body.appendChild(box);
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { box.classList.add('on'); });
    x.focus();
    try { history.pushState({ vw: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
    return body;
  }

  function close(fromPop) {
    if (!box) return;
    var b = box; box = null;
    b.classList.remove('on');
    setTimeout(function () { b.remove(); }, 200);
    document.documentElement.style.overflow = '';
    if (pushed && fromPop !== true) { pushed = false; try { history.back(); } catch (e) {} }
    pushed = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function showPdf(href, title) {
    var body = build(title, href, true);
    var msg = document.createElement('p'); msg.className = 'vw-msg'; msg.textContent = T.load; body.appendChild(msg);
    var mine = box;
    loadPdfjs().then(function (lib) {
      return lib.getDocument(href).promise;
    }).then(function (pdf) {
      if (box !== mine) return;
      msg.remove();
      var w = Math.min(body.clientWidth - 32, 1100), dpr = Math.min(window.devicePixelRatio || 1, 2);
      var chain = Promise.resolve();
      for (var i = 1; i <= pdf.numPages; i++) {
        (function (n) {
          chain = chain.then(function () {
            if (box !== mine) return;
            return pdf.getPage(n).then(function (page) {
              var v1 = page.getViewport({ scale: 1 });
              var vp = page.getViewport({ scale: (w / v1.width) * dpr });
              var c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
              c.style.width = (vp.width / dpr) + 'px';
              body.appendChild(c);
              return page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            });
          });
        })(i);
      }
      return chain;
    }).catch(function () {
      if (box !== mine) return;
      msg.innerHTML = T.err + ' <a href="' + href + '" target="_blank" rel="noopener">' + T.open + '</a>';
    });
  }

  function showImg(href, alt) {
    var body = build(alt || '', href, false);
    var img = document.createElement('img'); img.src = href; img.alt = alt || '';
    img.addEventListener('click', function (e) { e.stopPropagation(); body.classList.toggle('z'); });
    body.appendChild(img);
    var h = document.createElement('p'); h.className = 'vw-hint'; h.textContent = T.zoom; body.appendChild(h);
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.classList.contains('dl') && /\.pdf(\?|#|$)/i.test(href)) {
      e.preventDefault();
      var h1 = document.querySelector('h1');
      showPdf(a.href, (h1 ? h1.textContent : document.title) + ' · PDF');
    } else if (a.closest('.gallery') && /\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i.test(href)) {
      e.preventDefault();
      var im = a.querySelector('img');
      showImg(a.href, im ? im.alt : '');
    }
  });
  document.addEventListener('keydown', function (e) { if (box && e.key === 'Escape') close(); });
  window.addEventListener('popstate', function () { if (box) { pushed = false; close(true); } });
})();
