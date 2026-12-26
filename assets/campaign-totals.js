(() => {
  const pdfTarget = location.pathname === '/r/ge-bracket.html' ? '/assets/docs/ge-bracket.pdf' : null;
  let opening = false;
  const openPdf = () => { if (pdfTarget && !opening) { opening = true; location.replace(pdfTarget); } };
  if (location.origin !== 'https://corso4.me' || navigator.globalPrivacyControl === true ||
      [navigator.doNotTrack, window.doNotTrack].includes('1')) return openPdf();
  const u = new URL(location.href);
  if (!/^\/(?:es\/|it\/)?(?:index\.html|projects\/[a-z0-9-]+\.html)?$/.test(u.pathname) && !pdfTarget) return;
  const campaigns = new Set(['correa_v3','reloj_titanio_v2r','chapa','brida_cnc','scan_step','ge_bracket','aleron','qa','ge_bracket_fea','bracket_fea','volante_sw01','ventilador_bldc_p1','metal_am','resumen_2026','jetson_ip67_p1','bess_261_p1','cuadro_bici','rodete_p1','dron_mapeo_p1','juguete_inyeccion','patente_cad','marquesina_solar_p1','ventilador_bldc_p2','jetson_ip67_p2','bess_261_p2','rodete_p2','dron_mapeo_p2','separador_ciclonico','marquesina_solar_p2','vawt','tanque_1500l','estructura_acero','carcasa_snapfit','bomba_agua_re','fixture_cnc_modular','gabinete_chapa_configurable','molde_inyeccion_bicavidad','reductor_helicoidal','transportador_modular','util_soldadura_tubular','maqueta_tactil_modular']);
  const media = {linkedin:new Set(['social']),email:new Set(['email']),qa:new Set(['test'])};
  const variants = {linkedin:new Set(['primer_comentario','primer_comentario_pdf','post','perfil']),email:new Set(['talleres_mx','talleres_it','prospectos_mx','prospectos_it','general']),qa:new Set(['linkedin','email'])};
  const source = u.searchParams.get('utm_source');
  let medium = u.searchParams.get('utm_medium');
  let campaign = u.searchParams.get('utm_campaign');
  let content = u.searchParams.get('utm_content');
  // Compatibility for sheet-metal campaign links sent on 2026-12-21.
  // Normalize only the two known legacy combinations; no visitor identifiers.
  if (source === 'email' && medium === 'outreach' && content === null &&
      ((u.pathname === '/es/projects/sheetmetal.html' && campaign === 'talleres_mx') ||
       (u.pathname === '/it/projects/sheetmetal.html' && campaign === 'talleres_it')) &&
      ['utm_source','utm_medium','utm_campaign'].every(key => u.searchParams.getAll(key).length === 1)) {
    content = campaign;
    campaign = 'chapa';
    medium = 'email';
  }
  if (source === 'email' && ['molde_inyeccion_bicavidad', 'reductor_helicoidal', 'transportador_modular', 'util_soldadura_tubular', 'maqueta_tactil_modular'].includes(campaign)) {
    ['talleres_us','talleres_latam','talleres_es'].forEach(v => variants.email.add(v));
  }
  if (!campaigns.has(campaign) || !Object.hasOwn(media,source) || !media[source].has(medium) ||
      !variants[source].has(content) || (source === 'qa') !== (campaign === 'qa')) return openPdf();
  if (pdfTarget && (source !== 'linkedin' || !['ge_bracket','ge_bracket_fea'].includes(campaign) || content !== 'primer_comentario_pdf')) return openPdf();
  const count = () => {
    const request = fetch('https://corso4-campaign-counter.alonso-cort3.workers.dev/v1/count', {
      method:'POST', headers:{'Content-Type':'text/plain'},
      body:[source,campaign,content].join(':'), credentials:'omit', referrerPolicy:'no-referrer',
      keepalive:true, cache:'no-store'
    }).catch(() => {});
    if (pdfTarget) { void request.then(openPdf); setTimeout(openPdf,350); }
  };
  if (document.prerendering) document.addEventListener('prerenderingchange',count,{once:true});
  else count();
})();
