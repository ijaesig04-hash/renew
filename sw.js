// Network-first navigation. Offline fallback is limited to the exact requested page.
var C='s1renew-v4',S=new URL(self.registration.scope);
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
 if(r.mode==='navigate'&&dashboard(u)){
   var canonical=new URL('index.html',S.href).href;
   // Standard same-origin navigation: no random URL, no forced hard refresh.
   // Never replace an explicit server/security response with cached dashboard HTML.
   e.respondWith(fetch(r,{cache:'no-cache'}).then(async function(res){
     if(!res.ok||!/text\/html/i.test(res.headers.get('content-type')||''))return res;
     var body=await res.clone().text(),m=/name=["']renew-ver["']\s+content=["'](\d{14})["']/.exec(body);
     if(!m)return res;
     var want=u.searchParams.get('renew_target')||'';
     if(want&&m[1]<want)return res;
     var c=await caches.open(C),prior=await c.match(canonical),old=prior&&/name=["']renew-ver["']\s+content=["'](\d{14})["']/.exec(await prior.text());
     if(!old||m[1]>=old[1])return store(canonical,res);
     return res;
   }).catch(function(){return caches.open(C).then(function(c){return c.match(canonical)}).then(function(h){return h||Response.error()})}));return;
 }
 if(r.mode==='navigate'){
   var fresh=new URL(r.url);fresh.searchParams.set('_',String(Date.now()));fresh.hash='';
   var canonical=dashboard(u)?new URL('index.html',S.href).href:r.url,key=dashboard(u)?canonical:u.origin+u.pathname;
   function nav(url){return online(new Request(url,{cache:'no-store',credentials:'same-origin'})).then(function(res){if(!/text\/html/i.test(res.headers.get('content-type')||''))throw Error('not html');return res})}
   e.respondWith(nav(fresh.href).catch(function(){return nav(r.url)}).catch(function(err){if(dashboard(u))return nav(canonical);throw err}).then(function(res){return store(key,res)}).catch(function(){return caches.open(C).then(function(c){return c.match(key).then(function(h){if(h||!dashboard(u))return h;return caches.open('s1renew-v3').then(function(old){return old.match(canonical).then(function(x){return x||old.match(S.href)})})})}).then(function(h){return h||Response.error()})}));return
 }
 e.respondWith(online(r).then(function(res){return store(r,res)}).catch(function(){return caches.open(C).then(function(c){return c.match(r)}).then(function(h){return h||Response.error()})}));
});