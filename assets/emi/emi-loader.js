(() => {
  if (document.querySelector('#emi-companion') || window.__emiScheduled) return;
  window.__emiScheduled = true;
  const start=()=>import('./emi-widget.js?v=20261113a').catch(()=>{
    const a=document.createElement('a');a.href='https://emstudios.tech/#contact';a.textContent='EMi ↗';a.setAttribute('aria-label','Contact EM Studios');a.style.cssText='position:fixed;right:20px;bottom:20px;z-index:90;border:1px solid #00a3ff77;border-radius:30px;padding:12px 18px;background:#07101f;color:#d7edff;font:13px system-ui;text-decoration:none';document.body.append(a);
  });
  if('requestIdleCallback'in window)requestIdleCallback(start,{timeout:1800});else setTimeout(start,900);
})();
