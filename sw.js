// Network-first navigation. Offline fallback is limited to the exact requested page.
var C='s1renew-v3',S=new URL(self.registration.scope);
self.addEventListener('install',function(e){e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
function dashboard(u){return u.origin===S.origin&&(u.pathname===S.pathname||u.pathname===S.pathname+'index.html')}
function online(r){return fetch(r,{cache:'no-store'}).then(function(res){if(!res.ok)throw Error('network');return res})}
function store(key,res){var cp=res.clone();return caches.open(C).then(function(c){return c.put(key,cp)}).catch(function(){}).then(function(){return res})}
self.addEventListener('fetch',function(e){
 var r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||/supabase\.co$/.test(u.hostname))return;
 var lib=/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(u.hostname);
 if(u.origin!==self.location.origin&&!lib)return;
 if(dashboard(u)&&r.mode!=='navigate'&&(u.searchParams.has('__renew_check')||r.cache==='no-store')){e.respondWith(online(r).catch(function(){return Response.error()}));return}
 if(lib){e.respondWith(caches.open(C).then(function(c){return c.match(r).then(function(h){return h||fetch(r).then(function(res){if(res.ok){var cp=res.clone();c.put(r,cp).catch(function(){})}return res})})}));return}
 if(r.mode==='navigate'){
   var fresh=new URL(r.url);fresh.searchParams.set('_',String(Date.now()));fresh.hash='';
   var key=u.origin+u.pathname,canonical=dashboard(u)?new URL('index.html',S.href).href:r.url;
   function nav(url){return online(new Request(url,{cache:'no-store',credentials:'same-origin'})).then(function(res){if(!/text\/html/i.test(res.headers.get('content-type')||''))throw Error('not html');return res})}
   e.respondWith(nav(fresh.href).catch(function(){return nav(r.url)}).catch(function(err){if(dashboard(u))return nav(canonical);throw err}).then(function(res){return store(key,res)}).catch(function(){return caches.open(C).then(function(c){return c.match(key).then(function(h){return h||(dashboard(u)?c.match(canonical):null)})}).then(function(h){return h||Response.error()})}));return
 }
 e.respondWith(online(r).then(function(res){return store(r,res)}).catch(function(){return caches.open(C).then(function(c){return c.match(r)}).then(function(h){return h||Response.error()})}));
});