/* "Start a project" form. Opens from any [data-start] link; the link's mailto stays as a no-JS fallback.
   Submissions go to Forminit (EU). The Forminit SDK is loaded only when the form is opened. */
(function () {
  var FORM_ID = 's7w6w2xf98m';
  var SDK = 'https://forminit.com/sdk/v1/forminit.js';
  var lang = (document.documentElement.lang || 'en').slice(0, 2);
  var up = /\/(projects|es|it)\//.test(location.pathname) ? '../' : '';
  var privacy = (lang === 'en' ? up : (/\/(es|it)\/projects\//.test(location.pathname) ? '../' : '')) + 'privacy.html';
  var T = {
    en: {
      title: 'Start a project', intro: 'Tell me what you need. I reply within 24 hours with questions or a fixed quote.',
      name: 'Name', email: 'E-mail', company: 'Company', opt: 'optional', service: 'Service',
      services: ['3D CAD modeling', 'Technical drawings', 'Sheet metal and DXF', 'Scan / STL to STEP', 'Not sure yet'],
      timeline: 'Timeline', timelines: ['As soon as possible', 'Within 2 weeks', 'Within a month', 'Flexible'],
      files: 'Link to your files', filesPh: 'Google Drive, WeTransfer, Dropbox…',
      details: 'Project details', detailsPh: 'What are you building, what do you need from me, and in which format?',
      note: 'I only use these details to reply to you.', privacy: 'Privacy policy',
      send: 'Send request', sending: 'Sending…', close: 'Close',
      okTitle: 'Request received', ok: 'Thanks. I’ll reply to {email} within 24 hours.',
      err: 'Something went wrong. Please try again or write to hello@corso4.me.',
      wait: 'Please wait a few seconds and try again.', field: 'Please check this field.'
    },
    es: {
      title: 'Iniciar un proyecto', intro: 'Cuéntame qué necesitas. Respondo en menos de 24 horas con preguntas o un presupuesto cerrado.',
      name: 'Nombre', email: 'Correo', company: 'Empresa', opt: 'opcional', service: 'Servicio',
      services: ['Modelado CAD 3D', 'Planos técnicos', 'Chapa metálica y DXF', 'Escaneo / STL a STEP', 'Aún no lo sé'],
      timeline: 'Plazo', timelines: ['Lo antes posible', 'En 2 semanas', 'En un mes', 'Flexible'],
      files: 'Enlace a tus archivos', filesPh: 'Google Drive, WeTransfer, Dropbox…',
      details: 'Detalles del proyecto', detailsPh: '¿Qué estás desarrollando, qué necesitas de mí y en qué formato?',
      note: 'Solo uso estos datos para responderte.', privacy: 'Política de privacidad',
      send: 'Enviar solicitud', sending: 'Enviando…', close: 'Cerrar',
      okTitle: 'Solicitud recibida', ok: 'Gracias. Te respondo a {email} en menos de 24 horas.',
      err: 'Algo salió mal. Inténtalo de nuevo o escribe a hello@corso4.me.',
      wait: 'Espera unos segundos y vuelve a intentarlo.', field: 'Revisa este campo.'
    },
    it: {
      title: 'Avvia un progetto', intro: 'Raccontami di cosa hai bisogno. Rispondo entro 24 ore con domande o un preventivo fisso.',
      name: 'Nome', email: 'E-mail', company: 'Azienda', opt: 'facoltativo', service: 'Servizio',
      services: ['Modellazione CAD 3D', 'Disegni tecnici', 'Lamiera e DXF', 'Scansione / STL a STEP', 'Non lo so ancora'],
      timeline: 'Tempistica', timelines: ['Il prima possibile', 'Entro 2 settimane', 'Entro un mese', 'Flessibile'],
      files: 'Link ai tuoi file', filesPh: 'Google Drive, WeTransfer, Dropbox…',
      details: 'Dettagli del progetto', detailsPh: 'Cosa stai sviluppando, di cosa hai bisogno e in quale formato?',
      note: 'Uso questi dati solo per risponderti.', privacy: 'Informativa privacy',
      send: 'Invia richiesta', sending: 'Invio in corso…', close: 'Chiudi',
      okTitle: 'Richiesta ricevuta', ok: 'Grazie. Ti rispondo a {email} entro 24 ore.',
      err: 'Qualcosa è andato storto. Riprova o scrivi a hello@corso4.me.',
      wait: 'Attendi qualche secondo e riprova.', field: 'Controlla questo campo.'
    }
  };
  var t = T[lang] || T.en;
  function L(txt, opt) { return '<span class="sf-l">' + txt + (opt ? ' <em>(' + t.opt + ')</em>' : '') + '</span>'; }
  function opts(list) { return list.map(function (o) { return '<option>' + o + '</option>'; }).join(''); }

  var dlg = document.createElement('dialog');
  dlg.className = 'sf';
  dlg.setAttribute('aria-labelledby', 'sf-title');
  dlg.innerHTML =
    '<button class="sf-x" type="button" aria-label="' + t.close + '">×</button>' +
    '<div class="sf-body">' +
    '<h2 id="sf-title">' + t.title + '</h2><p class="sf-intro">' + t.intro + '</p>' +
    '<form id="sf-form" novalidate>' +
    '<div class="sf-row"><label>' + L(t.name) + '<input name="fi-sender-fullName" autocomplete="name" required maxlength="120"></label>' +
    '<label>' + L(t.email) + '<input name="fi-sender-email" type="email" autocomplete="email" required maxlength="160"></label></div>' +
    '<label>' + L(t.company, 1) + '<input name="fi-sender-company" autocomplete="organization" maxlength="120"></label>' +
    '<div class="sf-row"><label>' + L(t.service) + '<select name="fi-select-service">' + opts(t.services) + '</select></label>' +
    '<label>' + L(t.timeline) + '<select name="fi-select-timeline">' + opts(t.timelines) + '</select></label></div>' +
    '<label>' + L(t.files, 1) + '<input name="fi-url-files" type="url" inputmode="url" placeholder="' + t.filesPh + '"></label>' +
    '<label>' + L(t.details) + '<textarea name="fi-text-details" rows="5" required maxlength="5000" placeholder="' + t.detailsPh + '"></textarea></label>' +
    '<input type="hidden" name="fi-text-context"><input type="hidden" name="fi-text-language" value="' + lang + '">' +
    '<input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" class="sf-hp">' +
    '<p class="sf-msg" role="alert"></p>' +
    '<div class="sf-foot"><button class="sf-send" type="submit">' + t.send + '</button>' +
    '<p class="sf-note">' + t.note + ' <a href="' + privacy + '">' + t.privacy + '</a></p></div>' +
    '</form>' +
    '<div class="sf-done" hidden><h2>' + t.okTitle + '</h2><p></p></div>' +
    '</div>';
  document.body.appendChild(dlg);

  var form = dlg.querySelector('#sf-form'), msg = dlg.querySelector('.sf-msg'), btn = dlg.querySelector('.sf-send');
  var done = dlg.querySelector('.sf-done'), sending = false, sdk = null;

  function head(h) { dlg.querySelector('#sf-title').hidden = h; dlg.querySelector('.sf-intro').hidden = h; }
  function loadSdk() {
    if (sdk) return sdk;
    sdk = new Promise(function (res, rej) {
      if (window.Forminit) return res();
      var s = document.createElement('script');
      s.src = SDK; s.onload = res; s.onerror = function () { sdk = null; rej(); };
      document.head.appendChild(s);
    });
    return sdk;
  }
  function open(ctx) {
    form.hidden = false; done.hidden = true; msg.textContent = ''; head(false);
    form.elements['fi-text-context'].value = (ctx || '') + ' · ' + location.pathname;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    loadSdk().catch(function () {});
    setTimeout(function () { form.elements['fi-sender-fullName'].focus(); }, 30);
  }
  function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-start]');
    if (!a) return;
    e.preventDefault();
    var m = /subject=([^&]*)/.exec(a.getAttribute('href') || '');
    open(m ? decodeURIComponent(m[1]) : a.textContent.trim());
  });
  dlg.querySelector('.sf-x').addEventListener('click', close);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });

  function bad(name) {
    var el = name && form.elements[name];
    msg.textContent = el ? t.field : t.err;
    if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
  }
  form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    msg.textContent = '';
    var need = ['fi-sender-fullName', 'fi-sender-email', 'fi-text-details'];
    for (var i = 0; i < need.length; i++) {
      var f = form.elements[need[i]];
      if (!f.value.trim() || (f.type === 'email' && !f.checkValidity())) return bad(need[i]);
    }
    var u = form.elements['fi-url-files'];
    if (u.value.trim() && !/^https?:\/\//i.test(u.value.trim())) u.value = 'https://' + u.value.trim();
    var fd = new FormData(form);
    ['fi-sender-company', 'fi-url-files'].forEach(function (k) { if (!String(fd.get(k) || '').trim()) fd.delete(k); });
    fd.set('fi-sender-fullName', fd.get('fi-sender-fullName').replace(/[‘’]/g, "'"));
    sending = true; btn.disabled = true; btn.textContent = t.sending;
    loadSdk().then(function () {
      var fi = new window.Forminit();
      return fi.submit(FORM_ID, fd);
    }).then(function (r) {
      var data = r && r.data, err = r && r.error;
      var ok = !err && data && (typeof data.hashId === 'string' || (data.submission && typeof data.submission.hashId === 'string'));
      if (ok) {
        form.hidden = true; done.hidden = false; head(true);
        done.querySelector('p').textContent = t.ok.replace('{email}', form.elements['fi-sender-email'].value.trim());
        form.reset();
        return;
      }
      if (err && /TOO_MANY/i.test(err.code || err.error || err.message || '')) { msg.textContent = t.wait; return; }
      var fname = err && (err.fieldName || ((/"([^"]+)"/.exec(err.message || '') || [])[1]));
      bad(fname);
    }).catch(function () { msg.textContent = t.err; })
      .then(function () { sending = false; btn.disabled = false; btn.textContent = t.send; });
  });
})();

/* Aggregate campaign measurement, only for known public UTM labels. */
(() => {
  const loader = document.createElement("script");
  loader.src = "/assets/campaign-totals.js";
  document.head.appendChild(loader);
})();
