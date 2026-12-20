// 신규 접속은 서버 우선. 열린 화면을 자동으로 새로고침하지 않는다.
var C='s1renew-v3';
self.addEventListener('install',function(e){e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){
 var r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||/supabase\.co$/.test(u.hostname))return;
 var lib=/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(u.hostname);
 if(u.origin!==self.location.origin&&!lib)return;
 if(u.origin===self.location.origin&&u.searchParams.has('__renew_check')){e.respondWith(fetch(r,{cache:'no-store'}).catch(function(){return Response.error()}));return}
 if(lib){e.respondWith(caches.open(C).then(function(c){return c.match(r).then(function(h){return h||fetch(r).then(function(res){if(res.ok){var cp=res.clone();c.put(r,cp).catch(function(){})}return res})})}));return}
 if(r.mode==='navigate'){
   var fresh=new URL(r.url);fresh.searchParams.set('_',String(Date.now()));fresh.hash='';
   var canonical=u.origin+u.pathname;
   e.respondWith(fetch(new Request(fresh.href,{cache:'no-store',credentials:'same-origin'})).then(function(res){if(!res.ok)throw Error('navigation');var cp=res.clone();return caches.open(C).then(function(c){return c.put(canonical,cp)}).catch(function(){}).then(function(){return res})}).catch(function(){return caches.open(C).then(function(c){return c.match(canonical).then(function(h){return h||c.match(r,{ignoreSearch:true})}).then(function(h){return h||c.match(new URL('./',r.url).href)}).then(function(h){return h||Response.error()})})}));return
 }
 e.respondWith(fetch(r,{cache:'no-store'}).then(function(res){if(res.ok){var cp=res.clone();caches.open(C).then(function(c){return c.put(r,cp)}).catch(function(){})}return res}).catch(function(){return caches.open(C).then(function(c){return c.match(r)}).then(function(h){return h||Response.error()})}));
});