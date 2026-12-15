(() => {
  if (location.origin !== 'https://corso4.me' || navigator.globalPrivacyControl === true ||
      [navigator.doNotTrack, window.doNotTrack].includes('1')) return;
  const u = new URL(location.href);
  if (!/^\/(?:es\/|it\/)?(?:index\.html|projects\/[a-z0-9-]+\.html)?$/.test(u.pathname)) return;
  const campaigns = new Set(['correa_v3','reloj_titanio_v2r','chapa','brida_cnc','scan_step','ge_bracket','aleron','qa']);
  const media = {linkedin:new Set(['social']),email:new Set(['email']),qa:new Set(['test'])};
  const variants = {linkedin:new Set(['primer_comentario','post','perfil']),email:new Set(['talleres_mx','talleres_it','prospectos_mx','prospectos_it','general']),qa:new Set(['linkedin','email'])};
  const source = u.searchParams.get('utm_source');
  const medium = u.searchParams.get('utm_medium');
  const campaign = u.searchParams.get('utm_campaign');
  const content = u.searchParams.get('utm_content');
  if (!campaigns.has(campaign) || !Object.hasOwn(media,source) || !media[source].has(medium) ||
      !variants[source].has(content) || (source === 'qa') !== (campaign === 'qa')) return;
  const count = () => {
    void fetch('https://corso4-campaign-counter.alonso-cort3.workers.dev/v1/count', {
      method:'POST', headers:{'Content-Type':'text/plain'},
      body:[source,campaign,content].join(':'), credentials:'omit', referrerPolicy:'no-referrer',
      keepalive:true, cache:'no-store'
    }).catch(() => {});
  };
  if (document.prerendering) document.addEventListener('prerenderingchange',count,{once:true});
  else count();
})();
