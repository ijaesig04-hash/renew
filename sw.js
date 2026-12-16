// 계약 견적서 대시보드 — 항상 최신 화면(서버 먼저), 인터넷이 끊겼을 때만 저장본
var C='s1renew-v3';
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(/supabase\.co$/.test(u.hostname))return;               // 자료는 항상 서버에서 직접
  var lib=/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(u.hostname);
  if(u.origin!==location.origin&&!lib)return;
  if(lib){ // 도구 파일: 저장본 먼저(빠름)
    e.respondWith(caches.match(r).then(function(h){return h||fetch(r).then(function(res){if(res.ok){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)})}return res})}));return}
  // 화면(페이지)은 중간 서버 저장본도 건너뛰게 주소에 시각을 붙여 받음
  var fr=r.mode==='navigate'?new Request(u.origin+u.pathname+(u.search?u.search+'&':'?')+'_='+Date.now(),{cache:'no-store',credentials:'same-origin'}):r;
  e.respondWith(fetch(fr,{cache:'no-store'}).then(function(res){if(res.ok&&!u.searchParams.has('t')){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)})}return res}).catch(function(){return caches.match(r,{ignoreSearch:true}).then(function(h){return h||(r.mode==='navigate'?caches.match('./'):Response.error())})}));
});
