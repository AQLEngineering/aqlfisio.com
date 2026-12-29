/* AQL commercial assistant. Replacement for the former website widget only. */
(() => {
 if(document.querySelector('aql-commercial-assistant'))return;
 import('/assets/aql-commercial-assistant/widget.mjs?v=2026.12.29.1-r2').then(m=>m.mountCommercialAssistant('es',location.hostname==='127.0.0.1'||location.hostname==='localhost'?{preview:true,fetcher:(url,init)=>String(url).endsWith('/aql-commercial-lead')?Promise.resolve(new Response(JSON.stringify({accepted:true}),{headers:{'Content-Type':'application/json'}})):fetch(url,init)}:{})).catch(()=>{
  if(document.getElementById('aql-commercial-fallback'))return;
  const a=document.createElement('a');a.id='aql-commercial-fallback';a.href='mailto:geral@aqlfisio.com';a.textContent='Contacta con nosotros por correo';a.style.cssText='position:fixed;right:16px;bottom:16px;z-index:10000;background:#245de3;color:white;padding:13px 17px;border-radius:28px;text-decoration:none';document.body.appendChild(a);
 });
})();
