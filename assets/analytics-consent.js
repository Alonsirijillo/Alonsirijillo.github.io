(() => {
  'use strict';
  if (!['corso4.me', 'www.corso4.me'].includes(location.hostname)) return;
  const target = document.querySelector('[data-analytics-settings], footer .bar .wrap');
  if (!target || document.getElementById('corso4-analytics')) return;
  const id = '9b839202-522f-4464-9da8-a5cdbb04e2be';
  const key = 'corso4.analytics.v1';
  const expiresIn = 180 * 86400000;
  const lang = ['es','it'].includes(document.documentElement.lang) ? document.documentElement.lang : 'en';
  const copy = {
    en: ['Analytics preferences','Optional: count page visits and campaign sources in Umami.','Allow analytics','Keep analytics off','Analytics on','Analytics off','Privacy policy','Analytics off (browser preference)'],
    es: ['Preferencias de analítica','Opcional: contar visitas y su campaña de origen con Umami.','Permitir analítica','Mantener la analítica desactivada','Analítica activada','Analítica desactivada','Política de privacidad','Analítica desactivada por tu navegador'],
    it: ['Preferenze di analisi','Facoltativo: conta le visite e le campagne di provenienza con Umami.','Consenti analisi','Mantieni le analisi disattivate','Analisi attive','Analisi disattivate','Informativa sulla privacy','Analisi disattivate dal browser']
  }[lang];
  const dnt = navigator.globalPrivacyControl === true || [navigator.doNotTrack, window.doNotTrack].includes('1');
  const privacy = /\/privacy\.html$/.test(location.pathname);
  let choice;
  let tracker;
  let sent = false;
  const read = () => {
    try { const r = JSON.parse(localStorage.getItem(key)); return r && r.until > Date.now() ? r.value : null; }
    catch (_) { return null; }
  };
  choice = read();
  function add(tag, text, parent) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  const box = add('details', '', target);
  box.id = 'corso4-analytics';
  box.style.cssText = 'flex:1 0 100%;max-width:100%;margin-block:8px;font-size:.9rem';
  if (privacy) box.open = true;
  const summary = add('summary', copy[0], box);
  summary.style.cursor = 'pointer';
  add('p', copy[1], box);
  const allow = add('button', copy[2], box);
  const decline = add('button', copy[3], box);
  for (const button of [allow, decline]) {
    button.type = 'button';
    button.style.cssText = 'font:inherit;margin:4px;padding:4px 8px;cursor:pointer';
  }
  const status = add('p', '', box);
  status.setAttribute('role','status');
  if (!privacy) {
    const link = add('a', copy[6], box);
    link.href = (lang === 'en' ? '' : '/' + lang) + '/privacy.html#corso4-analytics';
  }
  function apply() {
    const on = choice === 'allow' && !dnt;
    status.textContent = dnt ? copy[7] : on ? copy[4] : copy[5];
    allow.setAttribute('aria-pressed',String(on));
    decline.setAttribute('aria-pressed',String(!on));
    allow.disabled = dnt;
    if (!on || privacy || tracker || sent) return;
    tracker = document.createElement('script');
    tracker.src = 'https://cloud.umami.is/script.js';
    tracker.referrerPolicy = 'no-referrer';
    tracker.dataset.websiteId = id;
    tracker.dataset.autoTrack = 'false';
    tracker.dataset.domains = 'corso4.me,www.corso4.me';
    tracker.onload = () => {
      if (choice !== 'allow' || dnt || sent || !window.umami) return;
      const params = new URLSearchParams(location.search);
      const clean = new URLSearchParams();
      for (const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
        const v = params.get(k);
        if (v && /^[a-z0-9_-]{1,80}$/i.test(v)) clean.set(k,v);
      }
      sent = true;
      void Promise.resolve(window.umami.track({website:id,hostname:location.hostname,
        url:location.pathname + (clean.size ? '?' + clean : '')
      })).catch(() => {});
    };
    tracker.onerror = () => { tracker.remove(); tracker = null; };
    document.head.appendChild(tracker);
  }
  function save(value) {
    choice = value;
    try { localStorage.setItem(key,JSON.stringify({value,until:Date.now()+expiresIn})); } catch (_) {}
    apply();
  }
  allow.addEventListener('click',() => save('allow'));
  decline.addEventListener('click',() => save('decline'));
  window.addEventListener('storage',(e) => { if (!e.key || e.key === key) { choice = read(); apply(); } });
  apply();
})();
